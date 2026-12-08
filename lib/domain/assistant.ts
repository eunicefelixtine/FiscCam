import type { AssistantAnswer, KnowledgeEntry, Locale } from "./types";

const STOP_WORDS = new Set([
  "le", "la", "les", "de", "des", "du", "un", "une", "et", "en", "au", "aux", "à", "a",
  "je", "tu", "il", "elle", "nous", "vous", "ils", "elles", "que", "qui", "quoi", "est",
  "sont", "mon", "ma", "mes", "pour", "avec", "sur", "dans", "par", "ce", "cette", "ces",
  "the", "a", "an", "of", "to", "in", "on", "for", "and", "is", "are", "my", "i", "do",
  "does", "how", "what", "can", "should", "with", "me", "you",
  "comment", "pourquoi", "quand", "combien", "quel", "quelle", "quels", "quelles", "ou",
  "which", "why", "when", "where",
]);

export function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(input: string): string[] {
  return normalize(input)
    .split(" ")
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

/**
 * Recherche dans la base de connaissances validée (BF-39).
 * Aucun appel à un modèle génératif : la réponse est toujours une fiche
 * validée et sourcée, ou un aveu explicite de non-réponse.
 */
export function answerQuestion(
  question: string,
  locale: Locale,
  knowledge: KnowledgeEntry[] = [],
  limit = 3,
): AssistantAnswer {
  const tokens = tokenize(question);
  const usable = knowledge.filter((entry) => entry.validated);

  const scored = usable
    .map((entry) => {
      const haystack = normalize(
        [
          entry.questionFr,
          entry.questionEn,
          entry.answerFr,
          entry.answerEn,
          entry.keywords.join(" "),
          entry.category,
        ].join(" "),
      );
      const keywordSet = new Set(entry.keywords.map(normalize));
      let score = 0;
      for (const token of tokens) {
        if (keywordSet.has(token)) score += 3;
        else if (haystack.includes(token)) score += 1;
        if (normalize(entry.questionFr).includes(token) || normalize(entry.questionEn).includes(token)) {
          score += 0.5;
        }
      }
      const keywordExact = entry.keywords.some((keyword) =>
        normalize(question).includes(normalize(keyword)),
      );
      if (keywordExact) score += 2;
      return { entry, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  const threshold = 2;

  if (!best || best.score < threshold) {
    return {
      matched: false,
      entryId: null,
      score: best?.score ?? 0,
      answerFr:
        "Je ne trouve pas de fiche validée pour cette question. Reformulez avec un mot-clé (NIU, IGS, TVA, patente, paiement) ou consultez votre centre des impôts. Je ne fournis jamais de réponse non vérifiée.",
      answerEn:
        "I cannot find a validated entry for this question. Rephrase using a keyword (NIU, IGS, VAT, licence, payment) or contact your tax office. I never provide unverified answers.",
      sources: [],
      suggestions: scored.slice(0, limit).map(({ entry }) => ({
        id: entry.id,
        questionFr: entry.questionFr,
        questionEn: entry.questionEn,
      })),
    };
  }

  return {
    matched: true,
    entryId: best.entry.id,
    score: best.score,
    answerFr: best.entry.answerFr,
    answerEn: best.entry.answerEn,
    sources: best.entry.sources,
    suggestions: scored
      .slice(1, limit + 1)
      .filter((item) => item.score > 0)
      .map(({ entry }) => ({
        id: entry.id,
        questionFr: entry.questionFr,
        questionEn: entry.questionEn,
      })),
  };
}
