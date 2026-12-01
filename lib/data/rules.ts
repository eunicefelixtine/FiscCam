import type { TaxRuleSet } from "@/lib/domain/types";

/**
 * Jeux de règles de démonstration.
 *
 * IMPORTANT : les barèmes ci-dessous sont PROVISOIRES. Ils illustrent le
 * paramétrage versionné du back-office (BF-41) et restent au statut `draft`
 * tant qu'ils n'ont pas été validés par un responsable fiscal. L'application
 * affiche donc systématiquement « barème provisoire » et « estimation non
 * officielle » (BF-28). Aucun taux ne doit être publié sans vérification des
 * textes en vigueur (loi de finances de l'année).
 */
export function seedRuleSets(): TaxRuleSet[] {
  const now = new Date("2026-01-15T09:00:00.000Z").toISOString();

  return [
    {
      id: "rules-2025-v1",
      year: 2025,
      version: 1,
      status: "archived",
      source: "Textes fiscaux 2025 (jeu de démonstration)",
      sourceDate: "2025-01-01",
      notesFr: "Version historique conservée pour l'audit. Remplacée par le jeu 2026.",
      notesEn: "Historical version kept for audit. Superseded by the 2026 ruleset.",
      igsBrackets: [
        { upTo: 2_000_000, amount: 30_000, labelFr: "CA ≤ 2 000 000", labelEn: "Turnover ≤ 2,000,000" },
        { upTo: 5_000_000, amount: 90_000, labelFr: "2 000 001 – 5 000 000", labelEn: "2,000,001 – 5,000,000" },
        { upTo: 10_000_000, amount: 250_000, labelFr: "5 000 001 – 10 000 000", labelEn: "5,000,001 – 10,000,000" },
        { upTo: 20_000_000, amount: 600_000, labelFr: "10 000 001 – 20 000 000", labelEn: "10,000,001 – 20,000,000" },
        { upTo: 50_000_000, amount: 1_500_000, labelFr: "20 000 001 – 50 000 000", labelEn: "20,000,001 – 50,000,000" },
        { upTo: null, amount: 2_500_000, labelFr: "> 50 000 000", labelEn: "> 50,000,000" },
      ],
      reelSimplifieRate: 0.055,
      reelSimplifieMinimum: 300_000,
      tvaRate: 0.1925,
      penalties: { monthlyRate: 0.015, maxRate: 0.5, graceDays: 30 },
      deadlines: {
        igsAnnual: { day: 30, month: 4 },
        simplifiedQuarterly: { day: 15, month: 1 },
      },
      createdBy: "seed",
      createdAt: "2025-01-10T08:00:00.000Z",
      updatedAt: "2025-12-31T18:00:00.000Z",
    },
    {
      id: "rules-2026-v1",
      year: 2026,
      version: 1,
      status: "draft",
      source: "Projet de loi de finances 2026 — barème provisoire à valider",
      sourceDate: "2026-01-01",
      notesFr:
        "Barème de travail, non validé. À confronter au texte publié avant toute publication. Les montants ne constituent pas un avis fiscal.",
      notesEn:
        "Working scale, not validated. Must be checked against the published text before release. Amounts are not tax advice.",
      igsBrackets: [
        { upTo: 2_000_000, amount: 30_000, labelFr: "CA ≤ 2 000 000", labelEn: "Turnover ≤ 2,000,000" },
        { upTo: 5_000_000, amount: 90_000, labelFr: "2 000 001 – 5 000 000", labelEn: "2,000,001 – 5,000,000" },
        { upTo: 10_000_000, amount: 250_000, labelFr: "5 000 001 – 10 000 000", labelEn: "5,000,001 – 10,000,000" },
        { upTo: 20_000_000, amount: 600_000, labelFr: "10 000 001 – 20 000 000", labelEn: "10,000,001 – 20,000,000" },
        { upTo: 50_000_000, amount: 1_500_000, labelFr: "20 000 001 – 50 000 000", labelEn: "20,000,001 – 50,000,000" },
        { upTo: null, amount: 2_500_000, labelFr: "> 50 000 000", labelEn: "> 50,000,000" },
      ],
      reelSimplifieRate: 0.055,
      reelSimplifieMinimum: 300_000,
      tvaRate: 0.1925,
      penalties: { monthlyRate: 0.015, maxRate: 0.5, graceDays: 30 },
      deadlines: {
        igsAnnual: { day: 30, month: 4 },
        simplifiedQuarterly: { day: 15, month: 1 },
      },
      createdBy: "seed",
      createdAt: now,
      updatedAt: now,
    },
  ];
}
