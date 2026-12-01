import { toMoney } from "./money";
import type {
  Regime,
  RegimeComparison,
  TaxBracket,
  TaxEstimate,
  TaxRuleSet,
} from "./types";

export class TaxValidationError extends Error {
  constructor(
    message: string,
    readonly field: "turnover" | "regime" | "rules",
  ) {
    super(message);
    this.name = "TaxValidationError";
  }
}

export const REGIME_LABELS: Record<Regime, { fr: string; en: string }> = {
  IGS: { fr: "Impôt Général Synthétique (IGS)", en: "General Synthetic Tax (IGS)" },
  REEL_SIMPLIFIE: { fr: "Réel simplifié", en: "Simplified actual regime" },
  REEL: { fr: "Réel (comptabilité complète)", en: "Actual regime (full accounting)" },
};

export function bracketForTurnover(
  brackets: TaxBracket[],
  turnover: number,
): TaxBracket | null {
  const sorted = [...brackets].sort((a, b) => {
    if (a.upTo === null) return 1;
    if (b.upTo === null) return -1;
    return a.upTo - b.upTo;
  });
  for (const bracket of sorted) {
    if (bracket.upTo === null || turnover <= bracket.upTo) return bracket;
  }
  return null;
}

/**
 * Estimation indicative de l'impôt pour un régime donné.
 * Le résultat n'est jamais officiel : il porte toujours la version de règles,
 * la source et la date de référence, plus l'avertissement BF-28.
 * Le régime réel n'est pas estimable automatiquement (comptabilité requise).
 */
export function estimateTax(
  regime: Regime,
  turnover: number,
  rules: TaxRuleSet,
): TaxEstimate {
  if (!Number.isFinite(turnover) || turnover < 0) {
    throw new TaxValidationError("Le chiffre d'affaires doit être positif.", "turnover");
  }
  if (!rules || rules.status === "archived") {
    throw new TaxValidationError("Aucun jeu de règles actif pour cette année.", "rules");
  }

  const base = {
    regime,
    turnover: toMoney(turnover),
    ruleSetId: rules.id,
    ruleVersion: rules.version,
    ruleYear: rules.year,
    ruleStatus: rules.status,
    source: rules.source,
    sourceDate: rules.sourceDate,
  };

  if (regime === "REEL") {
    return {
      ...base,
      amount: null,
      estimable: false,
      methodFr:
        "Le régime réel exige une comptabilité complète : l'impôt ne peut pas être estimé automatiquement par FiscCam.",
      methodEn:
        "The actual regime requires full accounting: FiscCam cannot estimate the tax automatically.",
      bracket: null,
      rate: null,
      minimumApplied: false,
    };
  }

  if (regime === "IGS") {
    const bracket = bracketForTurnover(rules.igsBrackets, base.turnover);
    if (!bracket) {
      return {
        ...base,
        amount: null,
        estimable: false,
        methodFr: "Aucune tranche IGS ne couvre ce chiffre d'affaires dans la version de règles active.",
        methodEn: "No IGS bracket covers this turnover in the active rule version.",
        bracket: null,
        rate: null,
        minimumApplied: false,
      };
    }
    return {
      ...base,
      amount: bracket.amount,
      estimable: true,
      methodFr: `Barème IGS, tranche « ${bracket.labelFr} » : montant annuel fixe.`,
      methodEn: `IGS scale, bracket "${bracket.labelEn}": fixed annual amount.`,
      bracket,
      rate: null,
      minimumApplied: false,
    };
  }

  // Réel simplifié : pourcentage du chiffre d'affaires, avec cotisation minimale.
  const computed = toMoney(base.turnover * rules.reelSimplifieRate);
  const minimumApplied = computed < rules.reelSimplifieMinimum;
  return {
    ...base,
    amount: minimumApplied ? rules.reelSimplifieMinimum : computed,
    estimable: true,
    methodFr: minimumApplied
      ? `Cotisation minimale appliquée (le taux de ${(rules.reelSimplifieRate * 100).toFixed(2)} % donnerait un montant inférieur).`
      : `Chiffre d'affaires × ${(rules.reelSimplifieRate * 100).toFixed(2)} %.`,
    methodEn: minimumApplied
      ? `Minimum contribution applied (the ${(rules.reelSimplifieRate * 100).toFixed(2)}% rate would give a lower amount).`
      : `Turnover × ${(rules.reelSimplifieRate * 100).toFixed(2)}%.`,
    bracket: null,
    rate: rules.reelSimplifieRate,
    minimumApplied,
  };
}

/** Compare IGS et réel simplifié pour un même chiffre d'affaires (BF-30). */
export function compareRegimes(turnover: number, rules: TaxRuleSet): RegimeComparison {
  const estimates = [
    estimateTax("IGS", turnover, rules),
    estimateTax("REEL_SIMPLIFIE", turnover, rules),
  ].filter((estimate) => estimate.estimable && estimate.amount !== null);

  if (estimates.length === 0) {
    return { turnover: toMoney(turnover), estimates: [], cheapest: null, difference: null };
  }

  const sorted = [...estimates].sort((a, b) => (a.amount ?? 0) - (b.amount ?? 0));
  const cheapest = sorted[0]?.regime ?? null;
  const difference =
    estimates.length === 2 ? Math.abs((estimates[0].amount ?? 0) - (estimates[1].amount ?? 0)) : null;

  return { turnover: toMoney(turnover), estimates, cheapest, difference };
}

export function pickRuleSetForYear(
  ruleSets: TaxRuleSet[],
  year: number,
  prefer: "published" | "latest" = "published",
): TaxRuleSet | null {
  const forYear = ruleSets.filter((rules) => rules.year === year);
  const published = forYear.filter((rules) => rules.status === "published");
  const pool = prefer === "published" && published.length > 0 ? published : forYear;
  if (pool.length === 0) return null;
  return [...pool].sort((a, b) => b.version - a.version)[0];
}

/** Prochaine échéance déclarative connue pour un régime (BF-41, paramétrable). */
export function nextDeadline(
  rules: TaxRuleSet,
  regime: Regime,
  from: Date = new Date(),
): Date | null {
  if (regime === "REEL") return null;
  if (regime === "IGS") {
    const { day, month } = rules.deadlines.igsAnnual;
    const candidate = new Date(Date.UTC(rules.year, month - 1, day));
    if (candidate.getTime() >= from.getTime()) return candidate;
    return new Date(Date.UTC(rules.year + 1, month - 1, day));
  }
  const { day, month } = rules.deadlines.simplifiedQuarterly;
  for (let year = from.getUTCFullYear(); year <= from.getUTCFullYear() + 1; year++) {
    for (let quarter = 0; quarter < 4; quarter++) {
      const candidate = new Date(Date.UTC(year, quarter * 3 + (month - 1), day));
      if (candidate.getTime() >= from.getTime()) return candidate;
    }
  }
  return null;
}
