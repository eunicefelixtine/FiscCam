"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSessionActor } from "@/lib/auth/actor";
import { createAndSendBroadcast, setAccountStatus } from "@/lib/store/repository";
import {
  broadcastSchema,
  suspendUserSchema,
  zodToActionResult,
  type ActionResult,
} from "@/lib/validation";

function fail(message: string): ActionResult<never> {
  return { ok: false, errors: {}, message };
}

export async function toggleAccountStatusAction(
  input: unknown,
): Promise<ActionResult<{ status: string }>> {
  const parsed = suspendUserSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const { actor } = await requireAdminSessionActor("admin.users");
    const updated = await setAccountStatus(
      parsed.data.userId,
      parsed.data.status,
      parsed.data.reason,
      actor,
    );
    revalidatePath("/", "layout");
    return { ok: true, data: { status: updated.status } };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Modification du compte impossible.");
  }
}

export async function sendBroadcastAction(input: unknown): Promise<
  ActionResult<{
    id: string;
    recipientCount: number;
    sentCount: number;
    failedCount: number;
  }>
> {
  const parsed = broadcastSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const { actor } = await requireAdminSessionActor("admin.broadcasts");
    const bc = await createAndSendBroadcast(parsed.data, actor);
    revalidatePath("/", "layout");
    return {
      ok: true,
      data: {
        id: bc.id,
        recipientCount: bc.recipientCount,
        sentCount: bc.sentCount,
        failedCount: bc.failedCount,
      },
    };
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Diffusion impossible.");
  }
}
