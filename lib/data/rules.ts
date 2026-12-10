import type { TaxRuleSet } from "@/lib/domain/types";

/**
 * Jeux de règles fiscales de référence.
 *
 * Source principale : loi n° 2024/020 du 23 décembre 2024 portant fiscalité
 * locale (articles C 39 à C 44), qui crée l'Impôt Général Synthétique (IGS) et
 * remplace l'impôt libératoire ainsi que le régime simplifié d'imposition.
 * Le barème ci-dessous est celui de l'article C 40 (10 classes). Les montants
 * sont les montants « principal » : les centimes additionnels communaux (CAC)
 * de 10 % sont appliqués séparément, et les adhérents d'un CGA bénéficient de
 * la réduction de 50 % prévue à l'article C 40 alinéa 2.
 *
 * Les seuils, taux et échéances restent paramétrables dans le back-office
 * (BF-41) afin de suivre chaque loi de finances sans modification du code.
 */
export function seedRuleSets(): TaxRuleSet[] {
  const barème2025 = [
    { upTo: 499_999, amount: 20_000, labelFr: "CA < 500 000", labelEn: "Turnover < 500,000" },
    { upTo: 999_999, amount: 30_000, labelFr: "500 000 – 999 999", labelEn: "500,000 – 999,999" },
    { upTo: 1_499_999, amount: 40_000, labelFr: "1 000 000 – 1 499 999", labelEn: "1,000,000 – 1,499,999" },
    { upTo: 1_999_999, amount: 50_000, labelFr: "1 500 000 – 1 999 999", labelEn: "1,500,000 – 1,999,999" },
    { upTo: 2_499_999, amount: 60_000, labelFr: "2 000 000 – 2 499 999", labelEn: "2,000,000 – 2,499,999" },
    { upTo: 4_999_999, amount: 150_000, labelFr: "2 500 000 – 4 999 999", labelEn: "2,500,000 – 4,999,999" },
    { upTo: 9_999_999, amount: 300_000, labelFr: "5 000 000 – 9 999 999", labelEn: "5,000,000 – 9,999,999" },
    { upTo: 19_999_999, amount: 500_000, labelFr: "10 000 000 – 19 999 999", labelEn: "10,000,000 – 19,999,999" },
    { upTo: 29_999_999, amount: 1_000_000, labelFr: "20 000 000 – 29 999 999", labelEn: "20,000,000 – 29,999,999" },
    { upTo: 49_999_999, amount: 2_000_000, labelFr: "30 000 000 – 49 999 999", labelEn: "30,000,000 – 49,999,999" },
  ];

  const common = {
    igsCacRate: 0.10,
    igsCgaReductionRate: 0.50,
    igsProfessionalTurnoverThreshold: 30_000_000,
    reelIsRate: 0.25,
    reelCacRate: 0.10,
    reelAdvanceRate: 0.022,
    tvaRate: 0.1925,
    penalties: { monthlyRate: 0.015, maxRate: 0.5, graceDays: 30 },
    deadlines: {
      igsDeclaration: { day: 15, month: 4 },
      igsQuarterly: { day: 15, month: 4 },
      dsfAnnual: { day: 15, month: 3 },
    },
  };

  return [
    {
      id: "rules-2025-v1",
      year: 2025,
      version: 1,
      status: "archived",
      source:
        "Loi n° 2024/020 du 23 décembre 2024 portant fiscalité locale, art. C 39-C 44 (CGI 2025)",
      sourceDate: "2024-12-23",
      notesFr:
        "Version historique conservée pour l'audit. Barème officiel IGS à 10 classes, hors CAC et avant réduction CGA.",
      notesEn:
        "Historical version kept for audit. Official 10-class IGS scale, excluding CAC and before the CGA reduction.",
      igsBrackets: barème2025,
      ...common,
      createdBy: "seed",
      createdAt: "2025-01-10T08:00:00.000Z",
      updatedAt: "2025-12-31T18:00:00.000Z",
    },
    {
      id: "rules-2026-v1",
      year: 2026,
      version: 1,
      status: "published",
      source:
        "Loi n° 2024/020 du 23 décembre 2024 portant fiscalité locale (art. C 40), CGI 2026 et circulaire LF 2026",
      sourceDate: "2026-01-01",
      notesFr:
        "Barème officiel de l'IGS (10 classes). Les montants affichés ajoutent 10 % de CAC ; les adhérents CGA bénéficient de −50 %. Le seuil des professions libérales est de 30 M FCFA (LF 2026).",
      notesEn:
        "Official 10-class IGS scale. Displayed amounts add 10% CAC; CGA members get −50%. The liberal-profession threshold is XAF 30M (2026 Finance Act).",
      igsBrackets: barème2025,
      ...common,
      createdBy: "seed",
      createdAt: "2026-01-15T09:00:00.000Z",
      updatedAt: "2026-01-15T09:00:00.000Z",
    },
  ];
}
