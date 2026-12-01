"use server";

import { revalidatePath } from "next/cache";
import {
  archiveRuleSet,
  createRuleSetVersion,
  publishRuleSet,
  updateRuleSet,
} from "@/lib/store/repository";
import { ruleSetInputSchema, zodToActionResult, type ActionResult } from "@/lib/validation";
import { getActor } from "@/lib/auth/actor";

function fail(message: string): ActionResult<never> {
  return { ok: false, errors: {}, message };
}

export async function createRuleVersionAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = ruleSetInputSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const rules = await createRuleSetVersion(parsed.data, getActor());
    revalidatePath("/", "layout");
    return { ok: true, data: { id: rules.id } };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Création impossible.");
  }
}

export async function updateRuleAction(
  id: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = ruleSetInputSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const rules = await updateRuleSet(id, parsed.data, getActor());
    revalidatePath("/", "layout");
    return { ok: true, data: { id: rules.id } };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Mise à jour impossible.");
  }
}

export async function publishRuleAction(id: string): Promise<ActionResult> {
  try {
    await publishRuleSet(id, getActor());
    revalidatePath("/", "layout");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Publication impossible.");
  }
}

export async function archiveRuleAction(id: string): Promise<ActionResult> {
  try {
    await archiveRuleSet(id, getActor());
    revalidatePath("/", "layout");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Archivage impossible.");
  }
}
