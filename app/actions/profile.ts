"use server";

import { revalidatePath } from "next/cache";
import { resolveMerchantActionContext } from "@/lib/auth/session";
import {
  createEstablishment,
  deleteEstablishment,
  inviteMerchantMember,
  revokeMerchantMember,
  updateMerchantProfile,
  updateReminderPreferences,
} from "@/lib/store/repository";
import {
  establishmentSchema,
  membershipInviteSchema,
  merchantProfileSchema,
  reminderPreferencesSchema,
  zodToActionResult,
  type ActionResult,
} from "@/lib/validation";

function fail(message: string): ActionResult<never> {
  return { ok: false, errors: {}, message };
}

export async function updateProfileAction(
  input: unknown,
): Promise<ActionResult<{ changedCount: number }>> {
  const parsed = merchantProfileSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const ctx = await resolveMerchantActionContext("profile.write");
    const result = await updateMerchantProfile(ctx.merchantId, parsed.data, ctx.actor);
    revalidatePath("/", "layout");
    return { ok: true, data: { changedCount: result.changedCount } };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Mise à jour du profil impossible.");
  }
}

export async function createEstablishmentAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = establishmentSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const ctx = await resolveMerchantActionContext("establishments.write");
    const est = await createEstablishment(ctx.merchantId, parsed.data, ctx.actor);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: est.id } };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Création de l'établissement impossible.");
  }
}

export async function deleteEstablishmentAction(
  establishmentId: string,
): Promise<ActionResult> {
  try {
    const ctx = await resolveMerchantActionContext("establishments.write");
    await deleteEstablishment(ctx.merchantId, establishmentId, ctx.actor);
    revalidatePath("/", "layout");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Suppression impossible.");
  }
}

export async function inviteMemberAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = membershipInviteSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const ctx = await resolveMerchantActionContext("team.write");
    const mem = await inviteMerchantMember(ctx.merchantId, parsed.data, ctx.actor);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: mem.id } };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Ajout du collaborateur impossible.");
  }
}

export async function revokeMemberAction(
  membershipId: string,
): Promise<ActionResult> {
  try {
    const ctx = await resolveMerchantActionContext("team.write");
    await revokeMerchantMember(ctx.merchantId, membershipId, ctx.actor);
    revalidatePath("/", "layout");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Révocation impossible.");
  }
}

export async function updateReminderPrefsAction(
  input: unknown,
): Promise<ActionResult> {
  const parsed = reminderPreferencesSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const ctx = await resolveMerchantActionContext("reminders.write");
    await updateReminderPreferences(ctx.userId, parsed.data, ctx.actor);
    revalidatePath("/", "layout");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(
      error instanceof Error ? error.message : "Mise à jour des préférences impossible.",
    );
  }
}
