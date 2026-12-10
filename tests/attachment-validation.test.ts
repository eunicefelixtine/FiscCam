import { describe, expect, it } from "vitest";
import { documentInputSchema, paymentSchema } from "@/lib/validation";

const payment = {
  obligationId: "obligation-1",
  amount: 25_000,
  date: "2026-10-14",
  method: "mobile_money" as const,
};

describe("validation des fichiers joints", () => {
  it("accepte les aperçus image et PDF dans les justificatifs", () => {
    const image = `data:image/webp;base64,${"A".repeat(1_000)}`;
    const pdf = "data:application/pdf;base64,JVBERi0xLjQ=";

    expect(paymentSchema.safeParse({ ...payment, proofKey: image }).success).toBe(true);
    expect(
      documentInputSchema.safeParse({
        type: "quittance",
        name: "Quittance octobre",
        fileKey: pdf,
        fileName: "quittance.pdf",
      }).success,
    ).toBe(true);
  });

  it("refuse les formats data URL non autorisés et les fichiers trop volumineux", () => {
    const unsupported = "data:image/svg+xml;base64,PHN2Zy8+";
    const oversized = `data:image/png;base64,${"A".repeat(3_500_000)}`;

    expect(paymentSchema.safeParse({ ...payment, proofKey: unsupported }).success).toBe(false);
    expect(
      documentInputSchema.safeParse({
        type: "other",
        name: "Document",
        fileKey: oversized,
        fileName: "document.png",
      }).success,
    ).toBe(false);
  });
});
