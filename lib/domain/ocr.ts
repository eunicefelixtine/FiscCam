import { toMoney } from "./money";

export interface InvoiceScanResult {
  supplier: string | null;
  date: string | null;
  amount: number | null;
  confidence: number;
  found: { supplier: boolean; date: boolean; amount: boolean };
}

const DATE_PATTERNS = [
  /\b(\d{4})-(\d{2})-(\d{2})\b/,
  /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/,
];

function normalizeDate(raw: { year: number; month: number; day: number }): string | null {
  const { year, month, day } = raw;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const iso = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const check = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(check.getTime())) return null;
  return iso;
}

function parseAmountToken(token: string): number | null {
  const cleaned = token.replace(/[^\d.,]/g, "").replace(/\./g, "").replace(/,/g, ".");
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) return null;
  return toMoney(value);
}

/**
 * Analyse un texte de facture fournisseur (OCR simulé ou collé).
 * Déterministe et testable : aucune dépendance à un service externe.
 * Le résultat est toujours proposé à la vérification humaine (BF-34).
 */
export function parseInvoiceText(raw: string): InvoiceScanResult {
  const text = raw.replace(/\r/g, "");
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  let date: string | null = null;
  for (const pattern of DATE_PATTERNS) {
    const match = text.match(pattern);
    if (!match) continue;
    if (match[0].includes("-") && match[1]?.length === 4) {
      date = normalizeDate({ year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) });
    } else {
      date = normalizeDate({ year: Number(match[3]), month: Number(match[2]), day: Number(match[1]) });
    }
    if (date) break;
  }

  // Montant : on privilégie la ligne « total TTC / net à payer », sinon le plus grand montant.
  const totalLine =
    lines.find((line) => /total\s*(ttc|g[ée]n[ée]ral)|net\s*[àa]\s*payer|montant\s*[àa]\s*payer/i.test(line)) ??
    lines.find((line) => /total/i.test(line) && !/sous[-\s]?total/i.test(line));
  const candidates: number[] = [];
  const scan = (line: string) => {
    for (const token of line.match(/\d[\d\s.,]{1,}/g) ?? []) {
      const amount = parseAmountToken(token);
      if (amount !== null && amount >= 100) candidates.push(amount);
    }
  };
  if (totalLine) scan(totalLine);
  if (candidates.length === 0) lines.forEach(scan);

  const amount = candidates.length > 0 ? Math.max(...candidates) : null;

  const supplierLine = lines.find((line) =>
    /[a-zA-ZÀ-ÿ]{3,}/.test(line) &&
    !/facture|invoice|reçu|recu|date|total|montant|niu|tél|tel/i.test(line),
  );

  const found = {
    supplier: Boolean(supplierLine),
    date: Boolean(date),
    amount: amount !== null,
  };
  const confidence = (Number(found.supplier) + Number(found.date) + Number(found.amount)) / 3;

  return {
    supplier: supplierLine ?? null,
    date,
    amount,
    confidence,
    found,
  };
}

export const SAMPLE_INVOICE_TEXT = `ETS MARCHÉ CENTRAL SARL
Facture n° 2026-0451
Date : 14/10/2026
Tissu wax (20 m) .......... 240 000
Fil et accessoires ......... 35 000
TVA 19,25 % ................ 52 894
Total TTC .................. 327 894 FCFA
NIU : P123456789012K`;
