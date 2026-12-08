import { describe, expect, it } from "vitest";
import { parseInvoiceText, SAMPLE_INVOICE_TEXT } from "@/lib/domain/ocr";

describe("parseInvoiceText (BF-34)", () => {
  it("extrait fournisseur, date et montant d'une facture type", () => {
    const result = parseInvoiceText(SAMPLE_INVOICE_TEXT);
    expect(result.supplier).toContain("ETS MARCHÉ CENTRAL");
    expect(result.date).toBe("2026-10-14");
    expect(result.amount).toBe(327_894);
    expect(result.confidence).toBe(1);
    expect(result.found).toEqual({ supplier: true, date: true, amount: true });
  });

  it("reconnaît une date ISO", () => {
    const result = parseInvoiceText("ACME SARL\nDate : 2026-02-03\nTotal 12 500 FCFA");
    expect(result.date).toBe("2026-02-03");
    expect(result.amount).toBe(12_500);
  });

  it("privilégie la ligne de total", () => {
    const result = parseInvoiceText(
      "Fournisseur Test\nSous-total 100 000\nTVA 19 250\nTotal TTC 119 250 FCFA",
    );
    expect(result.amount).toBe(119_250);
  });

  it("signale une confiance faible quand des champs manquent", () => {
    const result = parseInvoiceText("Montant : 5 000 FCFA");
    expect(result.found.date).toBe(false);
    expect(result.found.supplier).toBe(false);
    expect(result.confidence).toBeLessThan(0.5);
  });

  it("renvoie une confiance nulle sur un texte vide", () => {
    const result = parseInvoiceText("   \n  ");
    expect(result.supplier).toBeNull();
    expect(result.date).toBeNull();
    expect(result.amount).toBeNull();
    expect(result.confidence).toBe(0);
  });

  it("ignore les dates invalides", () => {
    const result = parseInvoiceText("Fournisseur\nDate : 45/13/2026\nTotal 2 000");
    expect(result.date).toBeNull();
  });
});
