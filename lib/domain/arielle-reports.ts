import type { Payment } from "./types";

export type ReportPeriod = "monthly" | "quarterly" | "annual";

export interface PaymentReportRow {
  key: string;
  label: string;
  amount: number;
  count: number;
}

export function periodKey(date: string, period: ReportPeriod): string {
  const [year, month] = date.slice(0, 7).split("-");
  if (period === "annual") return year;
  if (period === "quarterly") return `${year}-T${Math.ceil(Number(month) / 3)}`;
  return `${year}-${month}`;
}

export function paymentReport(payments: Payment[], period: ReportPeriod): PaymentReportRow[] {
  const totals = new Map<string, PaymentReportRow>();
  for (const payment of payments) {
    if (payment.status !== "recorded") continue;
    const key = periodKey(payment.date, period);
    const current = totals.get(key) ?? { key, label: key, amount: 0, count: 0 };
    current.amount += payment.amount;
    current.count += 1;
    totals.set(key, current);
  }
  return [...totals.values()].sort((a, b) => a.key.localeCompare(b.key));
}

export function paymentTaxReport(payments: Payment[], taxByObligation: Record<string, string>): PaymentReportRow[] {
  const totals = new Map<string, PaymentReportRow>();
  for (const payment of payments) {
    if (payment.status !== "recorded") continue;
    const tax = taxByObligation[payment.obligationId] ?? "AUTRE";
    const current = totals.get(tax) ?? { key: tax, label: tax, amount: 0, count: 0 };
    current.amount += payment.amount;
    current.count += 1;
    totals.set(tax, current);
  }
  return [...totals.values()].sort((a, b) => b.amount - a.amount);
}

export interface MobileMoneyResult {
  provider: "MTN" | "ORANGE";
  status: "pending" | "confirmed" | "failed";
  reference: string;
  message: string;
}

export function initiateDemoMobileMoney(provider: "MTN" | "ORANGE", amount: number, reference: string): MobileMoneyResult {
  if (amount <= 0) return { provider, status: "failed", reference, message: "Montant invalide." };
  return { provider, status: "pending", reference: reference || `${provider}-DEMO-${Date.now()}`, message: "Interface préparée : confirmation externe requise. Aucun débit réel." };
}

export interface StatementEntry {
  id: string;
  date: string;
  amount: number;
  reference: string;
  status: "matched" | "proposed";
}

export function reconcileMobileMoney(entries: StatementEntry[], payments: Payment[]) {
  const unmatched = entries.filter((entry) =>
    !payments.some((payment) => payment.status === "recorded" &&
      payment.reference === entry.reference && payment.amount === entry.amount),
  );
  return { proposedPayments: unmatched.map((entry) => ({ ...entry, status: "proposed" as const })), matchedCount: entries.length - unmatched.length };
}

export function csvEscape(value: unknown): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export function paymentsToCsv(payments: Payment[]): string {
  const rows = [["reference", "obligation", "date", "montant_xaf", "mode", "statut"], ...payments.map((payment) => [
    payment.reference ?? "",
    payment.obligationId,
    payment.date,
    String(payment.amount),
    payment.method,
    payment.status,
  ])];
  return rows.map((row) => row.map(csvEscape).join(",")).join("\n");
}

export interface ShareLink {
  token: string;
  expiresAt: string;
  revoked: boolean;
  scope: "payments" | "documents";
}

export function createShareLink(scope: "payments" | "documents", hours = 24): ShareLink {
  const expires = new Date();
  expires.setHours(expires.getHours() + hours);
  const token = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);
  return { token, expiresAt: expires.toISOString(), revoked: false, scope };
}
