import { toMoney } from "./money";
import type { Regime, TaxBracket, TaxEstimate, TaxRuleSet } from "./types";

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
  IGS: {
    fr: "Impôt Général Synthétique (IGS)",
    en: "General Synthetic Tax (IGS)",
  },
  REEL: {
    fr: "Régime du réel",
    en: "Actual regime",
  },
};

export interface EstimateOptions {
  /** Adhérent d'un Centre de Gestion Agréé : IGS réduit de moitié. */
  cgaMember?: boolean;
  /** Profession libérale : seuil IGS abaissé à 30 M FCFA (LF 2026). */
  isProfessional?: boolean;
}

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

export function igsThreshold(rules: TaxRuleSet, isProfessional = false): number {
  if (isProfessional) return rules.igsProfessionalTurnoverThreshold;
  // Une dernière tranche ouverte signifie que l'IGS n'a pas de plafond.
  if (rules.igsBrackets.some((bracket) => bracket.upTo === null)) {
    return Number.POSITIVE_INFINITY;
  }
  // La borne haute du barème est incluse : le seuil légal est la première
  // valeur qui en sort (ex. dernière classe 49 999 999 => seuil 50 000 000).
  const last = [...rules.igsBrackets]
    .sort((a, b) => (b.upTo ?? 0) - (a.upTo ?? 0))[0];
  return last?.upTo != null ? last.upTo + 1 : 50_000_000;
}

/** Régime légalement applicable compte tenu du chiffre d'affaires (art. 93 quater CGI). */
export function regimeForTurnover(
  turnover: number,
  rules: TaxRuleSet,
  isProfessional = false,
): Regime {
  return turnover < igsThreshold(rules, isProfessional) ? "IGS" : "REEL";
}

/**
 * Estimation indicative de l'impôt pour un régime donné.
 * Le résultat n'est jamais officiel : il porte toujours la version de règles,
 * la source et la date de référence, plus l'avertissement BF-28.
 *
 * - IGS : barème officiel (art. C 40 LPF) + réduction CGA éventuelle + CAC.
 * - Réel : non estimable automatiquement, une comptabilité complète est requise.
 */
export function estimateTax(
  regime: Regime,
  turnover: number,
  rules: TaxRuleSet,
  options: EstimateOptions = {},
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
    principalAmount: null,
    cgaDiscount: 0,
    cacAmount: 0,
    classNumber: null,
    cgaApplied: false,
    regimeRequired: null,
  };

  if (regime === "REEL") {
    return {
      ...base,
      amount: null,
      estimable: false,
      methodFr:
        "Le régime du réel exige une comptabilité complète (IS sur le bénéfice, TVA, DSF) : FiscCam ne peut pas estimer l'impôt automatiquement. Les acomptes d'IS représentent 2,2 % du CA mensuel.",
      methodEn:
        "The actual regime requires full accounting (corporate tax on profit, VAT, annual DSF): FiscCam cannot estimate the tax automatically. Corporate-tax advances equal 2.2% of monthly turnover.",
      bracket: null,
      rate: rules.reelIsRate,
    };
  }

  const upperBound = igsThreshold(rules, options.isProfessional);
  if (turnover >= upperBound) {
    return {
      ...base,
      amount: null,
      estimable: false,
      regimeRequired: "REEL",
      methodFr: `Avec un chiffre d'affaires de ${turnover.toLocaleString("fr-FR")} FCFA, vous relevez du régime du réel (seuil IGS : ${upperBound.toLocaleString("fr-FR")} FCFA). L'IGS ne s'applique pas.`,
      methodEn: `With turnover of ${turnover.toLocaleString("en-GB")} XAF, you fall under the actual regime (IGS threshold: ${upperBound.toLocaleString("en-GB")} XAF). IGS does not apply.`,
      bracket: null,
      rate: null,
    };
  }

  const brackets = [...rules.igsBrackets].sort((a, b) => {
    if (a.upTo === null) return 1;
    if (b.upTo === null) return -1;
    return a.upTo - b.upTo;
  });
  const bracket = bracketForTurnover(brackets, base.turnover);
  if (!bracket) {
    return {
      ...base,
      amount: null,
      estimable: false,
      methodFr:
        "Aucune tranche IGS ne couvre ce chiffre d'affaires dans la version de règles active.",
      methodEn:
        "No IGS bracket covers this turnover in the active rule version.",
      bracket: null,
      rate: null,
    };
  }

  const classNumber = brackets.indexOf(bracket) + 1;
  const principal = toMoney(bracket.amount);
  const cgaDiscount = options.cgaMember
    ? toMoney(principal * rules.igsCgaReductionRate)
    : 0;
  const taxablePrincipal = toMoney(principal - cgaDiscount);
  const cacAmount = toMoney(taxablePrincipal * rules.igsCacRate);
  const amount = toMoney(taxablePrincipal + cacAmount);

  const partsFr = [
    `Classe ${classNumber} (${bracket.labelFr}) : principal ${principal.toLocaleString("fr-FR")} FCFA`,
  ];
  const partsEn = [
    `Class ${classNumber} (${bracket.labelEn}): principal XAF ${principal.toLocaleString("en-GB")}`,
  ];
  if (cgaDiscount > 0) {
    partsFr.push(`réduction CGA −${cgaDiscount.toLocaleString("fr-FR")} FCFA`);
    partsEn.push(`CGA reduction −XAF ${cgaDiscount.toLocaleString("en-GB")}`);
  }
  partsFr.push(
    `CAC ${(rules.igsCacRate * 100).toFixed(0)} % : ${cacAmount.toLocaleString("fr-FR")} FCFA`,
  );
  partsEn.push(
    `CAC ${(rules.igsCacRate * 100).toFixed(0)}%: XAF ${cacAmount.toLocaleString("en-GB")}`,
  );

  return {
    ...base,
    amount,
    principalAmount: principal,
    cgaDiscount,
    cacAmount,
    classNumber,
    cgaApplied: cgaDiscount > 0,
    estimable: true,
    methodFr: `${partsFr.join(" ; ")}.`,
    methodEn: `${partsEn.join("; ")}.`,
    bracket,
    rate: null,
  };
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
  if (regime === "REEL") {
    const { day, month } = rules.deadlines.dsfAnnual;
    const candidate = new Date(Date.UTC(rules.year + 1, month - 1, day));
    if (candidate.getTime() >= from.getTime()) return candidate;
    return new Date(Date.UTC(rules.year + 2, month - 1, day));
  }
  const { day, month } = rules.deadlines.igsDeclaration;
  const candidate = new Date(Date.UTC(rules.year, month - 1, day));
  if (candidate.getTime() >= from.getTime()) return candidate;
  return new Date(Date.UTC(rules.year + 1, month - 1, day));
}
