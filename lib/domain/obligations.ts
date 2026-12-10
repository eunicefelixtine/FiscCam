import { toMoney } from "./money";
import { estimateTax } from "./tax";
import type {
  Establishment,
  MerchantProfile,
  Money,
  ObligationStatus,
  ObligationWithStatus,
  PenaltyEstimate,
  TaxObligation,
  TaxObligationType,
  TaxRuleSet,
} from "./types";

/**
 * Domaine obligations fiscales, statuts, filtres et pénalités (BF-07 à BF-09, BF-11, BF-15).
 */

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function makeIsoDate(year: number, month: number, day: number): string {
  const clampedMonth = Math.min(12, Math.max(1, month));
  const lastDayOfMonth = new Date(Date.UTC(year, clampedMonth, 0)).getUTCDate();
  const clampedDay = Math.min(lastDayOfMonth, Math.max(1, day));
  return `${year}-${pad2(clampedMonth)}-${pad2(clampedDay)}`;
}

export function toIsoDay(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function diffCalendarDays(targetIso: string, baseIso: string): number {
  const target = new Date(`${targetIso.slice(0, 10)}T00:00:00Z`).getTime();
  const base = new Date(`${baseIso.slice(0, 10)}T00:00:00Z`).getTime();
  return Math.round((target - base) / (24 * 3600 * 1000));
}

export interface GenerateObligationsInput {
  merchant: Pick<
    MerchantProfile,
    "id" | "regime" | "estimatedAnnualTurnover" | "cgaMember" | "isProfessional"
  >;
  establishment: Pick<Establishment, "id" | "name">;
  year: number;
  ruleSet: TaxRuleSet;
  now?: string;
}

/**
 * Génère les obligations fiscales annuelles selon le régime et le jeu de règles actif (BF-07).
 * Les montants sont des estimations indicatives en FCFA entiers (XAF).
 */
export function generateAnnualObligations({
  merchant,
  establishment,
  year,
  ruleSet,
  now = new Date().toISOString(),
}: GenerateObligationsInput): Omit<TaxObligation, "id">[] {
  const estimate = estimateTax(merchant.regime, merchant.estimatedAnnualTurnover, ruleSet, {
    cgaMember: merchant.cgaMember,
    isProfessional: merchant.isProfessional,
  });

  const shared = {
    merchantId: merchant.id,
    establishmentId: establishment.id,
    fiscalYear: year,
    regime: merchant.regime,
    source: "generated" as const,
    ruleSetId: ruleSet.id,
    ruleVersion: ruleSet.version,
    ruleStatus: ruleSet.status,
    ruleSource: ruleSet.source,
    ruleSourceDate: ruleSet.sourceDate,
    createdAt: now,
    updatedAt: now,
  };

  if (merchant.regime === "IGS") {
    if (!estimate.estimable || estimate.amount === null) {
      // CA hors IGS : aucune obligation IGS ne doit être générée.
      return [];
    }

    // L'IGS est acquitté par versements trimestriels (art. C 42 LPF) :
    // 15 avril, 15 juillet, 15 octobre et 15 janvier de l'année suivante.
    const annualAmount = estimate.amount;
    const quarterBase = Math.floor(annualAmount / 4);
    const remainder = annualAmount - quarterBase * 4;
    const { day, month } = ruleSet.deadlines.igsQuarterly;

    const items: Omit<TaxObligation, "id">[] = [0, 1, 2, 3].map((q) => {
      const absoluteMonth = month - 1 + q * 3;
      const dueYear = year + Math.floor(absoluteMonth / 12);
      const dueMonth = (absoluteMonth % 12) + 1;
      const amount = q === 3 ? quarterBase + remainder : quarterBase;
      return {
        ...shared,
        taxType: "IGS" as TaxObligationType,
        titleFr: `IGS ${year} — ${q + 1}ᵉ versement trimestriel — ${establishment.name}`,
        titleEn: `IGS ${year} — quarterly instalment ${q + 1} — ${establishment.name}`,
        periodLabel: `T${q + 1} ${year}`,
        dueDate: makeIsoDate(dueYear, dueMonth, day),
        estimatedAmount: amount,
        notes: estimate.methodFr,
      };
    });

    // La DSF (classes 8 à 10, CA ≥ 10 M) reste due séparément.
    if (merchant.estimatedAnnualTurnover >= 10_000_000) {
      items.push({
        ...shared,
        taxType: "DSF_ANNUELLE",
        titleFr: `Déclaration Statistique et Fiscale (DSF) ${year} — ${establishment.name}`,
        titleEn: `Annual Statistical & Tax Return (DSF) ${year} — ${establishment.name}`,
        periodLabel: `DSF ${year}`,
        dueDate: makeIsoDate(
          year + 1,
          ruleSet.deadlines.dsfAnnual.month,
          ruleSet.deadlines.dsfAnnual.day,
        ),
        estimatedAmount: 0,
        notes:
          "DSF obligatoire pour les contribuables IGS dont le CA atteint 10 millions FCFA.",
      });
    }

    return items;
  }

  // Régime du réel : acomptes mensuels d'IS (2,2 % du CA) + DSF annuelle.
  const monthlyAdvance = toMoney(
    (merchant.estimatedAnnualTurnover * ruleSet.reelAdvanceRate) / 12,
  );
  const monthly: Omit<TaxObligation, "id">[] = Array.from({ length: 12 }, (_, idx) => {
    const periodMonth = idx + 1;
    const dueMonth = periodMonth === 12 ? 1 : periodMonth + 1;
    const dueYear = periodMonth === 12 ? year + 1 : year;
    return {
      ...shared,
      taxType: "REEL_MENSUEL" as TaxObligationType,
      titleFr: `Déclaration mensuelle & acompte IS (${pad2(periodMonth)}/${year}) — ${establishment.name}`,
      titleEn: `Monthly return & corporate-tax advance (${pad2(periodMonth)}/${year}) — ${establishment.name}`,
      periodLabel: `${pad2(periodMonth)}/${year}`,
      dueDate: makeIsoDate(dueYear, dueMonth, 15),
      estimatedAmount: monthlyAdvance,
      notes:
        "Acompte indicatif d'IS (2,2 % du CA) ; la TVA et le solde d'IS dépendent de la comptabilité.",
    };
  });

  monthly.push({
    ...shared,
    taxType: "DSF_ANNUELLE",
    titleFr: `Déclaration Statistique et Fiscale (DSF) ${year} — ${establishment.name}`,
    titleEn: `Annual Statistical & Tax Return (DSF) ${year} — ${establishment.name}`,
    periodLabel: `DSF ${year}`,
    dueDate: makeIsoDate(
      year + 1,
      ruleSet.deadlines.dsfAnnual.month,
      ruleSet.deadlines.dsfAnnual.day,
    ),
    estimatedAmount: 0,
    notes: "Montant déterminé par la comptabilité complète.",
  });

  return monthly;
}

/**
 * Estime les pénalités de retard applicables à une obligation non soldée (BF-15).
 * Retourne `null` si aucun retard ou solde nul.
 */
export function computePenaltyEstimate(
  remainingAmount: Money,
  dueDate: string,
  ruleSet: TaxRuleSet | null,
  asOfDate: Date = new Date(),
): PenaltyEstimate | null {
  if (!ruleSet || remainingAmount <= 0) return null;
  const asOfIso = toIsoDay(asOfDate);
  const overdueDays = diffCalendarDays(asOfIso, dueDate);
  if (overdueDays <= 0) return null;

  const { monthlyRate, maxRate, graceDays } = ruleSet.penalties;
  const effectiveDays = Math.max(0, overdueDays - graceDays);
  const chargeableMonths = effectiveDays > 0 ? Math.ceil(effectiveDays / 30) : 0;
  const effectiveRate = Math.min(chargeableMonths * monthlyRate, maxRate);
  const penaltyAmount = toMoney(remainingAmount * effectiveRate);

  return {
    overdueDays,
    chargeableMonths,
    principalRemaining: remainingAmount,
    penaltyAmount,
    monthlyRate,
    maxRate,
    graceDays,
    ruleSetId: ruleSet.id,
    ruleVersion: ruleSet.version,
    ruleStatus: ruleSet.status,
    source: ruleSet.source,
    sourceDate: ruleSet.sourceDate,
  };
}

/**
 * Calcule le statut réel d'une obligation à partir des paiements enregistrés et de la date (BF-09).
 * Fonction exposée pour être réutilisée directement par le lot Paiements de SEUMEGNE Arielle.
 */
export function recomputeObligationStatus(
  obligation: TaxObligation,
  paidAmount: Money,
  ruleSet: TaxRuleSet | null,
  asOfDate: Date = new Date(),
): ObligationWithStatus {
  const safePaid = Math.max(0, toMoney(paidAmount));
  const remainingAmount = Math.max(0, obligation.estimatedAmount - safePaid);
  const asOfIso = toIsoDay(asOfDate);
  const daysUntilDue = diffCalendarDays(obligation.dueDate, asOfIso);

  let status: ObligationStatus;
  if (
    (obligation.estimatedAmount > 0 && safePaid >= obligation.estimatedAmount) ||
    (obligation.estimatedAmount === 0 && safePaid > 0)
  ) {
    status = "paid";
  } else if (daysUntilDue < 0) {
    status = "overdue";
  } else if (safePaid > 0) {
    status = "partially_paid";
  } else if (daysUntilDue <= 15) {
    status = "due";
  } else {
    status = "upcoming";
  }

  const penalty =
    status === "overdue"
      ? computePenaltyEstimate(
          remainingAmount > 0 ? remainingAmount : obligation.estimatedAmount,
          obligation.dueDate,
          ruleSet,
          asOfDate,
        )
      : null;

  return {
    ...obligation,
    paidAmount: safePaid,
    remainingAmount,
    status,
    penalty,
  };
}

export interface ObligationFilters {
  month?: string; // YYYY-MM
  taxType?: TaxObligationType | "all";
  status?: ObligationStatus | "all";
  establishmentId?: string | "all";
  query?: string;
}

export function filterObligations(
  obligations: ObligationWithStatus[],
  filters: ObligationFilters,
): ObligationWithStatus[] {
  const q = filters.query?.trim().toLowerCase() ?? "";
  return obligations.filter((item) => {
    if (filters.month && !item.dueDate.startsWith(filters.month)) return false;
    if (filters.taxType && filters.taxType !== "all" && item.taxType !== filters.taxType) {
      return false;
    }
    if (filters.status && filters.status !== "all" && item.status !== filters.status) {
      return false;
    }
    if (
      filters.establishmentId &&
      filters.establishmentId !== "all" &&
      item.establishmentId !== filters.establishmentId
    ) {
      return false;
    }
    if (q) {
      const hay = `${item.titleFr} ${item.titleEn} ${item.periodLabel} ${item.taxType}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
