"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedSession, resolveMerchantActionContext } from "@/lib/auth/session";
import {
  cancelPayment,
  createDocument,
  createPayment,
  deleteDocument,
  updateDocument,
  updatePayment,
} from "@/lib/store/repository";
import {
  documentInputSchema,
  paymentSchema,
  paymentUpdateSchema,
  zodToActionResult,
  type ActionResult,
} from "@/lib/validation";

function errorResult(message: string): ActionResult<never> {
  return { ok: false, errors: {}, message };
}

export async function createPaymentAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const ctx = await resolveMerchantActionContext("obligations.write");
    const payment = await createPayment(parsed.data, ctx.actor, ctx.merchantId);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: payment.id } };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Enregistrement impossible.");
  }
}

export async function updatePaymentAction(id: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = paymentUpdateSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const ctx = await resolveMerchantActionContext("obligations.write");
    const payment = await updatePayment(id, parsed.data, ctx.actor, ctx.merchantId);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: payment.id } };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Modification impossible.");
  }
}

export async function cancelPaymentAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await resolveMerchantActionContext("obligations.write");
    const payment = await cancelPayment(id, ctx.actor, ctx.merchantId);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: payment.id } };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Annulation impossible.");
  }
}

export async function createDocumentAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = documentInputSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const sessionCtx = await requireAuthenticatedSession();
    const actor = `${sessionCtx.user.fullName} (${sessionCtx.user.phone})`;
    const document = await createDocument(parsed.data, actor);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: document.id } };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Ajout impossible.");
  }
}

export async function updateDocumentAction(id: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = documentInputSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    const sessionCtx = await requireAuthenticatedSession();
    const actor = `${sessionCtx.user.fullName} (${sessionCtx.user.phone})`;
    const document = await updateDocument(id, parsed.data, actor);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: document.id } };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Modification impossible.");
  }
}

export async function deleteDocumentAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const sessionCtx = await requireAuthenticatedSession();
    const actor = `${sessionCtx.user.fullName} (${sessionCtx.user.phone})`;
    await deleteDocument(id, actor);
    revalidatePath("/", "layout");
    return { ok: true, data: { id } };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Suppression impossible.");
  }
}
