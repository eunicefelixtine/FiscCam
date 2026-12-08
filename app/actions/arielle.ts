"use server";

import { revalidatePath } from "next/cache";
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
    const payment = await createPayment(parsed.data);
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
    const payment = await updatePayment(id, parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: payment.id } };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Modification impossible.");
  }
}

export async function cancelPaymentAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const payment = await cancelPayment(id);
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
    const document = await createDocument(parsed.data);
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
    const document = await updateDocument(id, parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: document.id } };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Modification impossible.");
  }
}

export async function deleteDocumentAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    await deleteDocument(id);
    revalidatePath("/", "layout");
    return { ok: true, data: { id } };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Suppression impossible.");
  }
}
