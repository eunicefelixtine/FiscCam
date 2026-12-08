import { toMoney } from "./money";
import type { Invoice, InvoiceLine, OperationCategory, SaleOperation, ExpenseOperation, Locale } from "./types";

/* ------------------------------------------------------------------ */
/* Ventes et dépenses (BF-31, BF-32)                                   */
/* ------------------------------------------------------------------ */

export const OPERATION_CATEGORIES: OperationCategory[] = [
  {
    id: "vente_marchandises",
    kind: "sale",
    labelFr: "Vente de marchandises",
    labelEn: "Sale of goods",
    deductibility: "none",
    deductibleRate: 0,
  },
  {
    id: "prestation_services",
    kind: "sale",
    labelFr: "Prestation de services",
    labelEn: "Service provided",
    deductibility: "none",
    deductibleRate: 0,
  },
  {
    id: "vente_autre",
    kind: "sale",
    labelFr: "Autre produit",
    labelEn: "Other income",
    deductibility: "none",
    deductibleRate: 0,
  },
  {
    id: "achat_marchandises",
    kind: "expense",
    labelFr: "Achat de marchandises",
    labelEn: "Purchase of goods",
    deductibility: "full",
    deductibleRate: 1,
  },
  {
    id: "loyer",
    kind: "expense",
    labelFr: "Loyer commercial",
    labelEn: "Commercial rent",
    deductibility: "full",
    deductibleRate: 1,
  },
  {
    id: "salaires",
    kind: "expense",
    labelFr: "Salaires et charges",
    labelEn: "Salaries and charges",
    deductibility: "full",
    deductibleRate: 1,
  },
  {
    id: "fournitures",
    kind: "expense",
    labelFr: "Fournitures et petit matériel",
    labelEn: "Supplies and small equipment",
    deductibility: "full",
    deductibleRate: 1,
  },
  {
    id: "eau_electricite",
    kind: "expense",
    labelFr: "Eau et électricité",
    labelEn: "Water and electricity",
    deductibility: "full",
    deductibleRate: 1,
  },
  {
    id: "transport",
    kind: "expense",
    labelFr: "Transport de marchandises",
    labelEn: "Freight and transport",
    deductibility: "full",
    deductibleRate: 1,
  },
  {
    id: "telecom",
    kind: "expense",
    labelFr: "Télécommunications",
    labelEn: "Telecommunications",
    deductibility: "full",
    deductibleRate: 1,
  },
  {
    id: "carburant",
    kind: "expense",
    labelFr: "Carburant",
    labelEn: "Fuel",
    deductibility: "partial",
    deductibleRate: 0.5,
    noteFr: "Déductibilité partielle retenue par prudence : à confirmer selon le véhicule et l'activité.",
    noteEn: "Partial deductibility assumed for prudence: confirm according to vehicle and activity.",
  },
  {
    id: "restauration",
    kind: "expense",
    labelFr: "Restauration et réception",
    labelEn: "Meals and entertainment",
    deductibility: "partial",
    deductibleRate: 0.5,
    noteFr: "Déductibilité partielle retenue par prudence : à confirmer avec le comptable.",
    noteEn: "Partial deductibility assumed for prudence: confirm with the accountant.",
  },
  {
    id: "amendes",
    kind: "expense",
    labelFr: "Amendes et pénalités",
    labelEn: "Fines and penalties",
    deductibility: "none",
    deductibleRate: 0,
    noteFr: "Les amendes fiscales ne sont pas déductibles.",
    noteEn: "Tax fines are not deductible.",
  },
  {
    id: "frais_personnels",
    kind: "expense",
    labelFr: "Dépenses personnelles",
    labelEn: "Personal expenses",
    deductibility: "none",
    deductibleRate: 0,
    noteFr: "Une dépense personnelle ne peut pas être passée en charge de l'entreprise.",
    noteEn: "A personal expense cannot be booked as a business expense.",
  },
  {
    id: "autre_charge",
    kind: "expense",
    labelFr: "Autre charge professionnelle",
    labelEn: "Other business expense",
    deductibility: "none",
    deductibleRate: 0,
    noteFr: "À classer précisément pour connaître sa déductibilité.",
    noteEn: "Classify precisely to determine deductibility.",
  },
];

export function categoriesFor(kind: "sale" | "expense"): OperationCategory[] {
  return OPERATION_CATEGORIES.filter((category) => category.kind === kind);
}

export function getCategory(id: string): OperationCategory | undefined {
  return OPERATION_CATEGORIES.find((category) => category.id === id);
}

export interface PeriodTotals {
  sales: number;
  expenses: number;
  deductibleExpenses: number;
  result: number;
}

/** Totaux d'une période (bornes ISO incluses), base du préremplissage BF-29. */
export function periodTotals(
  sales: SaleOperation[],
  expenses: ExpenseOperation[],
  from: string,
  to: string,
): PeriodTotals {
  const inRange = (date: string) => date >= from && date <= to;
  const salesTotal = sales.filter((s) => inRange(s.date)).reduce((sum, s) => sum + s.amount, 0);
  const periodExpenses = expenses.filter((e) => inRange(e.date));

  const deductibleExpenses = periodExpenses.reduce((sum, expense) => {
    const category = getCategory(expense.categoryId);
    if (!category) return sum;
    return sum + toMoney(expense.amount * category.deductibleRate);
  }, 0);

  return {
    sales: toMoney(salesTotal),
    expenses: toMoney(periodExpenses.reduce((sum, e) => sum + e.amount, 0)),
    deductibleExpenses: toMoney(deductibleExpenses),
    result: toMoney(salesTotal - deductibleExpenses),
  };
}

export function categoryLabel(categoryId: string, locale: Locale): string {
  const category = getCategory(categoryId);
  return category ? (locale === "fr" ? category.labelFr : category.labelEn) : categoryId;
}

/* ------------------------------------------------------------------ */
/* Factures et reçus (BF-33)                                           */
/* ------------------------------------------------------------------ */

export interface InvoiceTotals {
  totalHT: number;
  tvaAmount: number;
  totalTTC: number;
}

/** Calcule les totaux d'une facture. Arrondi au franc CFA (pas de centimes). */
export function computeInvoiceTotals(
  lines: Pick<InvoiceLine, "quantity" | "unitPriceHT">[],
  options: { tvaRate: number; exempt: boolean },
): InvoiceTotals {
  const totalHT = toMoney(
    lines.reduce((sum, line) => sum + Math.max(0, line.quantity) * Math.max(0, line.unitPriceHT), 0),
  );
  const tvaAmount = options.exempt ? 0 : toMoney(totalHT * options.tvaRate);
  return { totalHT, tvaAmount, totalTTC: totalHT + tvaAmount };
}

export function buildInvoice(input: {
  id: string;
  number: string;
  clientName: string;
  clientPhone?: string;
  date: string;
  lines: InvoiceLine[];
  tvaRate: number;
  exempt: boolean;
  createdAt: string;
}): Invoice {
  const totals = computeInvoiceTotals(input.lines, { tvaRate: input.tvaRate, exempt: input.exempt });
  return { ...input, ...totals };
}

/** Numérotation séquentielle stable par année : FC-2026-0007. */
export function nextInvoiceNumber(existing: Invoice[], year: number): string {
  const prefix = `FC-${year}-`;
  const highest = existing
    .filter((invoice) => invoice.number.startsWith(prefix))
    .map((invoice) => Number.parseInt(invoice.number.slice(prefix.length), 10))
    .filter((value) => Number.isFinite(value))
    .reduce((max, value) => Math.max(max, value), 0);
  return `${prefix}${String(highest + 1).padStart(4, "0")}`;
}
