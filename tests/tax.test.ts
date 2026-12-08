import { describe, expect, it } from "vitest";
import {
  bracketForTurnover,
  compareRegimes,
  estimateTax,
  nextDeadline,
  pickRuleSetForYear,
  TaxValidationError,
} from "@/lib/domain/tax";
import { seedRuleSets } from "@/lib/data/rules";

const rules = seedRuleSets().find((set) => set.year === 2026)!;

describe("estimateTax — IGS (BF-27)", () => {
  it("applique le montant fixe de la tranche basse", () => {
    const result = estimateTax("IGS", 1_200_000, rules);
    expect(result.estimable).toBe(true);
    expect(result.amount).toBe(30_000);
    expect(result.bracket?.upTo).toBe(2_000_000);
  });

  it("respecte la borne haute incluse", () => {
    expect(estimateTax("IGS", 2_000_000, rules).amount).toBe(30_000);
    expect(estimateTax("IGS", 2_000_001, rules).amount).toBe(90_000);
  });

  it("utilise la dernière tranche ouverte", () => {
    expect(estimateTax("IGS", 80_000_000, rules).amount).toBe(2_500_000);
  });

  it("retourne null si aucune tranche ne couvre le CA", () => {
    const noBrackets = { ...rules, igsBrackets: [] };
    const result = estimateTax("IGS", 5_000_000, noBrackets);
    expect(result.estimable).toBe(false);
    expect(result.amount).toBeNull();
  });
});

describe("estimateTax — réel simplifié", () => {
  it("applique le taux paramétré", () => {
    const result = estimateTax("REEL_SIMPLIFIE", 20_000_000, rules);
    expect(result.amount).toBe(1_100_000);
    expect(result.minimumApplied).toBe(false);
  });

  it("applique la cotisation minimale sous le seuil", () => {
    const result = estimateTax("REEL_SIMPLIFIE", 1_000_000, rules);
    expect(result.amount).toBe(300_000);
    expect(result.minimumApplied).toBe(true);
  });

  it("arrondit au franc CFA", () => {
    // 10 000 001 × 5,5 % = 550 000,055
    expect(estimateTax("REEL_SIMPLIFIE", 10_000_001, rules).amount).toBe(550_000);
  });
});

describe("estimateTax — robustesse", () => {
  it("n'estime pas le régime réel", () => {
    const result = estimateTax("REEL", 20_000_000, rules);
    expect(result.estimable).toBe(false);
    expect(result.amount).toBeNull();
    expect(result.methodFr).toMatch(/comptabilité/i);
  });

  it("refuse un chiffre d'affaires négatif", () => {
    expect(() => estimateTax("IGS", -1, rules)).toThrow(TaxValidationError);
  });

  it("refuse un jeu de règles archivé", () => {
    const archived = { ...rules, status: "archived" as const };
    expect(() => estimateTax("IGS", 1_000_000, archived)).toThrow(TaxValidationError);
  });

  it("expose toujours la version, la source et le statut (BF-28)", () => {
    const result = estimateTax("IGS", 1_000_000, rules);
    expect(result.ruleSetId).toBe(rules.id);
    expect(result.ruleVersion).toBe(rules.version);
    expect(result.ruleStatus).toBe("draft");
    expect(result.sourceDate).toBe("2026-01-01");
    expect(result.source.length).toBeGreaterThan(10);
  });
});

describe("compareRegimes (BF-30)", () => {
  it("compare IGS et réel simplifié", () => {
    const comparison = compareRegimes(20_000_000, rules);
    expect(comparison.estimates).toHaveLength(2);
    expect(comparison.cheapest).toBe("IGS"); // 600 000 contre 1 100 000
    expect(comparison.difference).toBe(500_000);
  });

  it("signale l'égalité sans écart", () => {
    const equalRules = {
      ...rules,
      igsBrackets: [
        { upTo: null, amount: 300_000, labelFr: "Toutes tranches", labelEn: "All brackets" },
      ],
      reelSimplifieRate: 0,
      reelSimplifieMinimum: 300_000,
    };
    const comparison = compareRegimes(900_000, equalRules);
    expect(comparison.difference).toBe(0);
    expect(comparison.cheapest).not.toBeNull();
  });

  it("n'accepte qu'un CA positif pour la comparaison", () => {
    const comparison = compareRegimes(0, rules);
    expect(comparison.estimates.length).toBe(2);
  });
});

describe("sélection des règles et échéances (BF-41)", () => {
  it("privilégie la version publiée la plus récente", () => {
    const sets = [
      { ...rules, id: "draft-v3", version: 3, status: "draft" as const },
      { ...rules, id: "pub-v2", version: 2, status: "published" as const },
      { ...rules, id: "pub-v1", version: 1, status: "published" as const },
    ];
    expect(pickRuleSetForYear(sets, 2026)?.id).toBe("pub-v2");
  });

  it("bascule sur la dernière version si aucune n'est publiée", () => {
    const sets = [
      { ...rules, id: "draft-v2", version: 2, status: "draft" as const },
      { ...rules, id: "draft-v1", version: 1, status: "draft" as const },
    ];
    expect(pickRuleSetForYear(sets, 2026)?.id).toBe("draft-v2");
  });

  it("trouve la tranche correspondante", () => {
    expect(bracketForTurnover(rules.igsBrackets, 6_000_000)?.amount).toBe(250_000);
  });

  it("calcule la prochaine échéance IGS", () => {
    const deadline = nextDeadline(rules, "IGS", new Date("2026-02-01T00:00:00Z"));
    expect(deadline?.toISOString().slice(0, 10)).toBe("2026-04-30");
  });

  it("reporte l'échéance IGS à l'année suivante si dépassée", () => {
    const deadline = nextDeadline(rules, "IGS", new Date("2026-06-01T00:00:00Z"));
    expect(deadline?.toISOString().slice(0, 10)).toBe("2027-04-30");
  });
});
