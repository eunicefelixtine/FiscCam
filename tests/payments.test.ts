import { describe, expect, it } from "vitest";
import { isDocumentExpiringSoon, obligationSummary, recalculerObligation } from "@/lib/domain/payments";
import type { Obligation, Payment } from "@/lib/domain/types";
import { paymentReport, paymentTaxReport, reconcileMobileMoney, paymentsToCsv, initiateDemoMobileMoney } from "@/lib/domain/arielle-reports";

const obligation: Obligation = {
  id: "o1", taxType: "IGS", taxTypeLabelFr: "IGS", taxTypeLabelEn: "IGS",
  period: "2026", dueDate: "2026-04-30", amountDue: 250_000,
  status: "due", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z",
};

const payment = (amount: number, status: Payment["status"] = "recorded"): Payment => ({
  id: `p-${amount}`, obligationId: "o1", amount, date: "2026-10-01", method: "bank",
  status, clientId: `c-${amount}`, createdAt: "2026-10-01T00:00:00Z", updatedAt: "2026-10-01T00:00:00Z",
});

describe("lot Arielle — soldes et paiements", () => {
  it("calcule un paiement partiel", () => {
    expect(recalculerObligation(obligation, [payment(100_000)], new Date("2026-03-01T00:00:00Z")).status).toBe("partially_paid");
  });

  it("marque une obligation payée", () => {
    expect(recalculerObligation(obligation, [payment(250_000)], new Date("2026-10-01T00:00:00Z")).status).toBe("paid");
  });

  it("ignore un paiement annulé dans le solde", () => {
    expect(recalculerObligation(obligation, [payment(250_000, "cancelled")], new Date("2026-10-01T00:00:00Z")).status).toBe("late");
  });

  it("produit les indicateurs du tableau de bord", () => {
    const summary = obligationSummary([obligation], [payment(100_000)]);
    expect(summary.totalPaid).toBe(100_000);
    expect(summary.remaining).toBe(150_000);
    expect(summary.lateCount).toBe(1);
  });

  it("détecte un document expirant dans les 30 jours", () => {
    expect(isDocumentExpiringSoon("2026-12-15", new Date("2026-11-20T10:00:00Z"))).toBe(true);
    expect(isDocumentExpiringSoon("2027-01-15", new Date("2026-11-20T10:00:00Z"))).toBe(false);
  });

  it("agrège les paiements par période et par impôt", () => {
    const monthly = paymentReport([payment(100_000)], "monthly");
    expect(monthly[0].amount).toBe(100_000);
    const byTax = paymentTaxReport([payment(100_000)], { "o1": "IGS" });
    expect(byTax[0].label).toBe("IGS");
  });

  it("prépare les paiements Mobile Money sans débit réel", () => {
    const result = initiateDemoMobileMoney("MTN", 25_000, "DEMO-1");
    expect(result.status).toBe("pending");
    expect(result.reference).toBe("DEMO-1");
  });

  it("propose les relevés non rapprochés", () => {
    const result = reconcileMobileMoney([
      { id: "1", date: "2026-10-01", amount: 100_000, reference: "NEW-1", status: "proposed" },
    ], [payment(100_000)]);
    expect(result.proposedPayments).toHaveLength(1);
  });

  it("produit un CSV exploitable", () => {
    const csv = paymentsToCsv([payment(100_000)]);
    expect(csv).toContain("montant_xaf");
    expect(csv).toContain("100000");
  });
});
