"use server";

import { z } from "zod";
import { answerQuestion } from "@/lib/domain/assistant";
import { KNOWLEDGE_BASE } from "@/lib/data/knowledge";
import type { AssistantAnswer } from "@/lib/domain/types";

const questionSchema = z.object({
  question: z.string().trim().min(3).max(500),
  locale: z.enum(["fr", "en"]),
});

export async function askAssistantAction(
  input: unknown,
): Promise<{ ok: true; answer: AssistantAnswer } | { ok: false; message: string }> {
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Question trop courte ou invalide." };
  }
  const answer = answerQuestion(parsed.data.question, parsed.data.locale, KNOWLEDGE_BASE, 3);
  return { ok: true, answer };
}
