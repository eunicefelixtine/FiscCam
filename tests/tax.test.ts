import { describe, expect, it } from "vitest";
import {
  bracketForTurnover,
  estimateTax,
  igsThreshold,
  nextDeadline,
  pickRuleSetForYear,
  regimeForTurnover,
  TaxValidationError,
} from "@/lib/domain/tax";
import { seedRuleSets } from "@/lib/data/rules";

const rules = seedRuleSets().find((set) => set.year === 2026)!;

describe("barème IGS officiel (art. C 40, loi 2024/020)", () => {
  it("applique la classe 1 (CA < 500 000) à 20 000 FCFA principal", () => {
    const result = estimateTax("IGS", 499_999, rules);
    expect(result.estimable).toBe(true);
    expect(result.classNumber).toBe(1);
    expect(result.principalAmount).toBe(20_000);
    expect(result.cacAmount).toBe(2_000);
    expect(result.amount).toBe(22_000);
  });

  it("respecte les bornes hautes incluses entre classes", () => {
    expect(estimateTax("IGS", 1_499_999, rules).principalAmount).toBe(40_000);
    expect(estimateTax("IGS", 1_500_000, rules).principalAmount).toBe(50_000);
    expect(estimateTax("IGS", 2_499_999, rules).principalAmount).toBe(60_000);
    expect(estimateTax("IGS", 2_500_000, rules).principalAmount).toBe(150_000);
  });

  it("utilise la classe 10 pour la dernière tranche", () => {
    const result = estimateTax("IGS", 49_999_999, rules);
    expect(result.classNumber).toBe(10);
    expect(result.principalAmount).toBe(2_000_000);
    expect(result.amount).toBe(2_200_000);
  });

  it("applique 10 % de CAC sur le principal", () => {
    const result = estimateTax("IGS", 8_500_000, rules);
    expect(result.principalAmount).toBe(300_000);
    expect(result.cacAmount).toBe(30_000);
    expect(result.amount).toBe(330_000);
  });

  it("applique la réduction CGA de 50 % avant les CAC", () => {
    const result = estimateTax("IGS", 8_500_000, rules, { cgaMember: true });
    expect(result.cgaApplied).toBe(true);
    expect(result.cgaDiscount).toBe(150_000);
    expect(result.cacAmount).toBe(15_000);
    expect(result.amount).toBe(165_000);
  });

  it("refuse l'IGS au-delà du seuil et signale le régime du réel", () => {
    const result = estimateTax("IGS", 50_000_000, rules);
    expect(result.estimable).toBe(false);
    expect(result.amount).toBeNull();
    expect(result.regimeRequired).toBe("REEL");
  });

  it("abaisse le seuil à 30 M pour les professions libérales", () => {
    expect(estimateTax("IGS", 35_000_000, rules).estimable).toBe(true);
    const professional = estimateTax("IGS", 35_000_000, rules, { isProfessional: true });
    expect(professional.estimable).toBe(false);
    expect(professional.regimeRequired).toBe("REEL");
  });

  it("retourne null si aucune tranche ne couvre le CA", () => {
    const noBrackets = { ...rules, igsBrackets: [] };
    const result = estimateTax("IGS", 5_000_000, noBrackets);
    expect(result.estimable).toBe(false);
    expect(result.amount).toBeNull();
  });
});

describe("seuils et régime applicable", () => {
  it("calcule le seuil IGS général et professionnel", () => {
    expect(igsThreshold(rules)).toBe(50_000_000);
    expect(igsThreshold(rules, true)).toBe(30_000_000);
  });

  it("détermine le régime selon le chiffre d'affaires", () => {
    expect(regimeForTurnover(20_000_000, rules)).toBe("IGS");
    expect(regimeForTurnover(50_000_000, rules)).toBe("REEL");
    expect(regimeForTurnover(35_000_000, rules, true)).toBe("REEL");
  });
});

describe("estimateTax — robustesse", () => {
  it("n'estime pas le régime réel", () => {
    const result = estimateTax("REEL", 80_000_000, rules);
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
    expect(result.ruleStatus).toBe("published");
    expect(result.sourceDate).toBe("2026-01-01");
    expect(result.source).toMatch(/2024\/020/);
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
    expect(bracketForTurnover(rules.igsBrackets, 6_000_000)?.amount).toBe(300_000);
  });

  it("calcule la prochaine échéance de déclaration IGS au 15 avril", () => {
    const deadline = nextDeadline(rules, "IGS", new Date("2026-02-01T00:00:00Z"));
    expect(deadline?.toISOString().slice(0, 10)).toBe("2026-04-15");
  });

  it("reporte l'échéance IGS à l'année suivante si dépassée", () => {
    const deadline = nextDeadline(rules, "IGS", new Date("2026-06-01T00:00:00Z"));
    expect(deadline?.toISOString().slice(0, 10)).toBe("2027-04-15");
  });

  it("applique la DSF du régime réel au 15 mars de l'année suivante", () => {
    const deadline = nextDeadline(rules, "REEL", new Date("2026-06-01T00:00:00Z"));
    expect(deadline?.toISOString().slice(0, 10)).toBe("2027-03-15");
  });
});
