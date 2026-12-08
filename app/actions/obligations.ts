"use server";

import { revalidatePath } from "next/cache";
import { resolveMerchantActionContext } from "@/lib/auth/session";
import {
  addManualObligation,
  dispatchRemindersForDate,
  generateObligationsForMerchant,
  markNotificationRead,
} from "@/lib/store/repository";
import {
  manualObligationSchema,
  zodToActionResult,
  type ActionResult,
} from "@/lib/validation";

function fail(message: string): ActionResult<never> {
  return { ok: false, errors: {}, message };
}

export async function generateObligationsAction(
  year: number,
  establishmentId?: string,
): Promise<ActionResult<{ created: number; skippedDuplicates: number }>> {
  try {
    const ctx = await resolveMerchantActionContext("obligations.write");
    const result = await generateObligationsForMerchant(
      ctx.merchantId,
      year,
      ctx.actor,
      establishmentId || undefined,
    );
    revalidatePath("/", "layout");
    return { ok: true, data: result };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Génération impossible.");
  }
}

export async function createManualObligationAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = manualObligationSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const ctx = await resolveMerchantActionContext("obligations.write");
    const obligation = await addManualObligation(ctx.merchantId, parsed.data, ctx.actor);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: obligation.id } };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Ajout de l'obligation impossible.");
  }
}

export async function runRemindersNowAction(asOfDateIso?: string): Promise<
  ActionResult<{
    asOfDate: string;
    candidatesCount: number;
    sent: number;
    failed: number;
  }>
> {
  try {
    const ctx = await resolveMerchantActionContext("reminders.write");
    const targetDate = asOfDateIso ? new Date(`${asOfDateIso}T12:00:00Z`) : new Date();
    if (Number.isNaN(targetDate.getTime())) {
      return fail("Date de simulation invalide.");
    }
    const result = await dispatchRemindersForDate(targetDate, ctx.merchantId);
    revalidatePath("/", "layout");
    return {
      ok: true,
      data: {
        asOfDate: result.asOfDate,
        candidatesCount: result.candidatesCount,
        sent: result.sent,
        failed: result.failed,
      },
    };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Exécution des rappels impossible.");
  }
}

export async function markNotificationReadAction(
  notificationId: string,
): Promise<ActionResult> {
  try {
    const ctx = await resolveMerchantActionContext("obligations.read");
    await markNotificationRead(ctx.userId, notificationId);
    revalidatePath("/", "layout");
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Action impossible.");
  }
}
