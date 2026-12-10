import { describe, expect, it } from "vitest";
import { seedRuleSets } from "@/lib/data/rules";
import {
  computePenaltyEstimate,
  filterObligations,
  generateAnnualObligations,
  recomputeObligationStatus,
} from "@/lib/domain/obligations";
import type { Establishment, MerchantProfile, TaxObligation } from "@/lib/domain/types";

const ruleSet2026 = seedRuleSets().find((r) => r.year === 2026)!;

const merchantBase: Pick<MerchantProfile, "id" | "regime" | "estimatedAnnualTurnover"> = {
  id: "m1",
  regime: "IGS",
  estimatedAnnualTurnover: 8_500_000,
};

const estBase: Pick<Establishment, "id" | "name"> = {
  id: "est-1",
  name: "Boutique Akwa",
};

describe("génération annuelle des obligations (BF-07)", () => {
  it("génère 4 versements trimestriels IGS, sans patente ni DSF sous 10 M", () => {
    const list = generateAnnualObligations({
      merchant: merchantBase,
      establishment: estBase,
      year: 2026,
      ruleSet: ruleSet2026,
    });
    expect(list).toHaveLength(4);
    expect(list.every((item) => item.taxType === "IGS")).toBe(true);
    expect(list[0].estimatedAmount).toBe(82_500);
    expect(list[0].dueDate).toBe("2026-04-15");
    expect(list[3].dueDate).toBe("2027-01-15");
    expect(list.some((item) => item.taxType === "PATENTE")).toBe(false);
  });

  it("ajoute la DSF IGS au-delà de 10 M et répartit le montant total", () => {
    const list = generateAnnualObligations({
      merchant: { ...merchantBase, estimatedAnnualTurnover: 20_000_000 },
      establishment: estBase,
      year: 2026,
      ruleSet: ruleSet2026,
    });
    expect(list).toHaveLength(5);
    expect(list.filter((item) => item.taxType === "IGS")).toHaveLength(4);
    expect(list[0].estimatedAmount).toBe(275_000);
    expect(list[4].taxType).toBe("DSF_ANNUELLE");
    expect(list[4].dueDate).toBe("2027-03-15");
  });

  it("retire la réduction CGA du montant des versements", () => {
    const list = generateAnnualObligations({
      merchant: { ...merchantBase, cgaMember: true },
      establishment: estBase,
      year: 2026,
      ruleSet: ruleSet2026,
    });
    expect(list[0].estimatedAmount).toBe(41_250);
  });

  it("génère 12 déclarations mensuelles et la DSF pour le régime réel", () => {
    const list = generateAnnualObligations({
      merchant: { ...merchantBase, regime: "REEL", estimatedAnnualTurnover: 80_000_000 },
      establishment: estBase,
      year: 2026,
      ruleSet: ruleSet2026,
    });
    expect(list).toHaveLength(13);
    expect(list[0].taxType).toBe("REEL_MENSUEL");
    expect(list[0].estimatedAmount).toBe(146_667);
    expect(list[12].taxType).toBe("DSF_ANNUELLE");
  });

  it("ne génère aucune obligation IGS au-delà du seuil", () => {
    const list = generateAnnualObligations({
      merchant: { ...merchantBase, estimatedAnnualTurnover: 55_000_000 },
      establishment: estBase,
      year: 2026,
      ruleSet: ruleSet2026,
    });
    expect(list).toHaveLength(0);
  });
});

describe("statuts d'obligation (BF-09) et pénalités de retard (BF-15)", () => {
  const sample: TaxObligation = {
    id: "obl-test",
    merchantId: "m1",
    establishmentId: "est-1",
    taxType: "IGS",
    titleFr: "IGS 2026",
    titleEn: "IGS 2026",
    periodLabel: "2026",
    fiscalYear: 2026,
    dueDate: "2026-04-30",
    estimatedAmount: 200_000,
    regime: "IGS",
    source: "generated",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };

  it("calcule correctement les 5 statuts selon les paiements et la date", () => {
    expect(recomputeObligationStatus(sample, 0, ruleSet2026, new Date("2026-03-01T12:00:00Z")).status).toBe("upcoming");
    expect(recomputeObligationStatus(sample, 0, ruleSet2026, new Date("2026-04-20T12:00:00Z")).status).toBe("due");
    expect(recomputeObligationStatus(sample, 80_000, ruleSet2026, new Date("2026-04-20T12:00:00Z")).status).toBe("partially_paid");
    expect(recomputeObligationStatus(sample, 200_000, ruleSet2026, new Date("2026-05-20T12:00:00Z")).status).toBe("paid");
    expect(recomputeObligationStatus(sample, 50_000, ruleSet2026, new Date("2026-06-15T12:00:00Z")).status).toBe("overdue");
  });

  it("respecte les jours de grâce et plafonne la pénalité de retard", () => {
    // Dans les 30 jours de grâce -> 0 FCFA
    const inGrace = computePenaltyEstimate(100_000, "2026-04-30", ruleSet2026, new Date("2026-05-15T12:00:00Z"));
    expect(inGrace?.penaltyAmount).toBe(0);

    // 45 jours après échéance (15 jours après grâce -> 1 mois facturable à 1.5%)
    const oneMonth = computePenaltyEstimate(100_000, "2026-04-30", ruleSet2026, new Date("2026-06-14T12:00:00Z"));
    expect(oneMonth?.chargeableMonths).toBe(1);
    expect(oneMonth?.penaltyAmount).toBe(1_500);

    // Très long retard -> plafonné à maxRate (50%)
    const capped = computePenaltyEstimate(100_000, "2020-01-01", ruleSet2026, new Date("2026-06-14T12:00:00Z"));
    expect(capped?.penaltyAmount).toBe(50_000);
  });

  it("filtre les obligations par mois, statut et établissement (BF-11)", () => {
    const items = [
      recomputeObligationStatus(sample, 200_000, ruleSet2026, new Date("2026-04-20T12:00:00Z")),
      recomputeObligationStatus(
        { ...sample, id: "obl-2", establishmentId: "est-2", dueDate: "2026-12-10" },
        0,
        ruleSet2026,
        new Date("2026-12-06T12:00:00Z"),
      ),
    ];
    expect(filterObligations(items, { month: "2026-12" })).toHaveLength(1);
    expect(filterObligations(items, { status: "paid" })).toHaveLength(1);
    expect(filterObligations(items, { establishmentId: "est-2" })).toHaveLength(1);
  });
});
