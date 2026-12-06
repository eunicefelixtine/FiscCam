"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import {
  createInvoice,
  addExpense,
  addSale,
  syncOfflineBatch,
} from "@/lib/store/repository";
import {
  expenseSchema,
  invoiceInputSchema,
  offlineBatchSchema,
  saleSchema,
  zodToActionResult,
  type ActionResult,
} from "@/lib/validation";
import type { Invoice } from "@/lib/domain/types";

function errorResult(message: string): ActionResult<never> {
  return { ok: false, errors: {}, message };
}

export async function createSaleAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = saleSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    await requireAuthenticatedSession();
    const sale = await addSale(parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: sale.id } };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Enregistrement impossible.");
  }
}

export async function createExpenseAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    await requireAuthenticatedSession();
    const expense = await addExpense(parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, data: { id: expense.id } };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Enregistrement impossible.");
  }
}

export interface SyncActionResult {
  acceptedSales: number;
  acceptedExpenses: number;
  duplicates: number;
}

export async function syncOfflineAction(input: unknown): Promise<ActionResult<SyncActionResult>> {
  const parsed = offlineBatchSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    await requireAuthenticatedSession();
    const result = await syncOfflineBatch(parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, data: result };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Synchronisation impossible.");
  }
}

export async function createInvoiceAction(input: unknown): Promise<ActionResult<Invoice>> {
  const parsed = invoiceInputSchema.safeParse(input);
  if (!parsed.success) return zodToActionResult(parsed.error);
  try {
    await requireAuthenticatedSession();
    const invoice = await createInvoice(parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, data: invoice };
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Création impossible.");
  }
}
