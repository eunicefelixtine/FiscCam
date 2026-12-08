import { describe, expect, it } from "vitest";
import {
  categoryLabel,
  computeInvoiceTotals,
  nextInvoiceNumber,
  periodTotals,
} from "@/lib/domain/operations";
import type { ExpenseOperation, Invoice, SaleOperation } from "@/lib/domain/types";

const sale = (date: string, amount: number): SaleOperation => ({
  id: `s-${date}-${amount}`,
  clientId: `c-${date}-${amount}`,
  date,
  label: "Vente",
  categoryId: "vente_marchandises",
  amount,
  createdAt: `${date}T10:00:00Z`,
  syncedFromOffline: false,
});

const expense = (date: string, amount: number, categoryId: string): ExpenseOperation => ({
  id: `e-${date}-${amount}-${categoryId}`,
  clientId: `ce-${date}-${amount}-${categoryId}`,
  date,
  label: "Dépense",
  categoryId,
  amount,
  createdAt: `${date}T10:00:00Z`,
  syncedFromOffline: false,
});

describe("periodTotals (BF-29, BF-32)", () => {
  const sales = [sale("2026-01-05", 1_000_000), sale("2026-04-10", 500_000)];
  const expenses = [
    expense("2026-02-01", 200_000, "achat_marchandises"),
    expense("2026-02-02", 100_000, "carburant"), // 50 % déductible
    expense("2026-02-03", 50_000, "amendes"), // non déductible
    expense("2026-05-01", 90_000, "loyer"), // hors période
  ];

  it("additionne les ventes de la période", () => {
    expect(periodTotals(sales, expenses, "2026-01-01", "2026-03-31").sales).toBe(1_000_000);
  });

  it("calcule les dépenses déductibles avec les taux partiels", () => {
    const totals = periodTotals(sales, expenses, "2026-01-01", "2026-03-31");
    expect(totals.expenses).toBe(350_000);
    expect(totals.deductibleExpenses).toBe(250_000); // 200 000 + 50 000 + 0
  });

  it("calcule le résultat à partir des charges déductibles", () => {
    expect(periodTotals(sales, expenses, "2026-01-01", "2026-03-31").result).toBe(750_000);
  });

  it("retourne des zéros sur une période vide", () => {
    const totals = periodTotals(sales, expenses, "2027-01-01", "2027-12-31");
    expect(totals).toEqual({ sales: 0, expenses: 0, deductibleExpenses: 0, result: 0 });
  });

  it("libelle une catégorie en français et en anglais", () => {
    expect(categoryLabel("carbon", "fr")).toBe("carbon");
    expect(categoryLabel("loyer", "fr")).toBe("Loyer commercial");
    expect(categoryLabel("loyer", "en")).toBe("Commercial rent");
  });
});

describe("computeInvoiceTotals (BF-33)", () => {
  it("calcule la TVA au taux de 19,25 % et arrondit", () => {
    const totals = computeInvoiceTotals(
      [
        { quantity: 10, unitPriceHT: 12_000 },
        { quantity: 1, unitPriceHT: 5_000 },
      ],
      { tvaRate: 0.1925, exempt: false },
    );
    expect(totals.totalHT).toBe(125_000);
    expect(totals.tvaAmount).toBe(24_063);
    expect(totals.totalTTC).toBe(149_063);
  });

  it("met la TVA à zéro pour une opération exonérée", () => {
    const totals = computeInvoiceTotals([{ quantity: 2, unitPriceHT: 10_000 }], {
      tvaRate: 0.1925,
      exempt: true,
    });
    expect(totals.tvaAmount).toBe(0);
    expect(totals.totalTTC).toBe(20_000);
  });

  it("gère les quantités décimales", () => {
    const totals = computeInvoiceTotals([{ quantity: 1.5, unitPriceHT: 4_000 }], {
      tvaRate: 0.1925,
      exempt: true,
    });
    expect(totals.totalHT).toBe(6_000);
  });

  it("ignore les valeurs négatives", () => {
    const totals = computeInvoiceTotals([{ quantity: -2, unitPriceHT: 5_000 }], {
      tvaRate: 0,
      exempt: true,
    });
    expect(totals.totalHT).toBe(0);
  });
});

describe("nextInvoiceNumber (BF-33)", () => {
  const invoice = (number: string): Invoice => ({
    id: number,
    number,
    clientName: "Client",
    date: "2026-01-01",
    lines: [],
    tvaRate: 0.1925,
    exempt: false,
    totalHT: 0,
    tvaAmount: 0,
    totalTTC: 0,
    createdAt: "2026-01-01T00:00:00Z",
  });

  it("démarre à 0001", () => {
    expect(nextInvoiceNumber([], 2026)).toBe("FC-2026-0001");
  });

  it("incrémente le plus grand numéro de l'année", () => {
    expect(nextInvoiceNumber([invoice("FC-2026-0002"), invoice("FC-2026-0007")], 2026)).toBe(
      "FC-2026-0008",
    );
  });

  it("ignore les factures des autres années", () => {
    expect(nextInvoiceNumber([invoice("FC-2025-0042")], 2026)).toBe("FC-2026-0001");
  });
});
