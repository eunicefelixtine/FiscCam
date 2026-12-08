import { describe, expect, it } from "vitest";
import { answerQuestion, normalize, tokenize } from "@/lib/domain/assistant";
import { KNOWLEDGE_BASE } from "@/lib/data/knowledge";
import type { KnowledgeEntry } from "@/lib/domain/types";

const validatedBase = KNOWLEDGE_BASE.filter((entry) => entry.validated);

describe("normalisation", () => {
  it("retire accents et ponctuation", () => {
    expect(normalize("Quel TAUX de TVA ?")).toBe("quel taux de tva");
  });

  it("supprime les mots vides", () => {
    expect(tokenize("comment payer la TVA de mon commerce")).toEqual([
      "payer",
      "tva",
      "commerce",
    ]);
  });
});

describe("answerQuestion (BF-39)", () => {
  it("retrouve la fiche NIU et cite ses sources", () => {
    const answer = answerQuestion("Où trouver mon NIU ?", "fr", validatedBase);
    expect(answer.matched).toBe(true);
    expect(answer.entryId).toBe("kb-niu");
    expect(answer.sources.length).toBeGreaterThan(0);
  });

  it("répond en anglais à une question anglaise", () => {
    const answer = answerQuestion("Which VAT rate should I apply?", "en", validatedBase);
    expect(answer.matched).toBe(true);
    expect(answer.entryId).toBe("kb-tva");
    expect(answer.answerEn).toMatch(/19.25/);
  });

  it("retrouve la fiche sur le régime fiscal", () => {
    const answer = answerQuestion("Comment choisir entre IGS et réel simplifié ?", "fr", validatedBase);
    expect(answer.matched).toBe(true);
    expect(answer.entryId).toBe("kb-regime");
  });

  it("admet ne pas savoir sans fiche validée", () => {
    const answer = answerQuestion("Quelle est la couleur du ciel à Douala ?", "fr", validatedBase);
    expect(answer.matched).toBe(false);
    expect(answer.entryId).toBeNull();
    expect(answer.answerFr).toMatch(/ne trouve pas/i);
  });

  it("ne sert jamais une fiche non validée", () => {
    const draft: KnowledgeEntry = {
      ...validatedBase[0],
      id: "kb-draft-secret",
      questionFr: "Question secrète sur le NIU",
      questionEn: "Secret NIU question",
      keywords: ["secret", "niu"],
      validated: false,
    };
    const answer = answerQuestion("secret niu", "fr", [draft]);
    expect(answer.matched).toBe(false);
    expect(answer.entryId).toBeNull();
  });

  it("propose des questions proches quand la réponse existe", () => {
    const answer = answerQuestion("TVA facture", "fr", validatedBase, 3);
    expect(answer.matched).toBe(true);
    expect(answer.suggestions.length).toBeGreaterThan(0);
    expect(answer.suggestions.every((suggestion) => suggestion.id !== answer.entryId)).toBe(true);
  });
});
