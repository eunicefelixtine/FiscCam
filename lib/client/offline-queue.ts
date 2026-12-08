"use client";

import type { SaleInput, ExpenseInput } from "@/lib/validation";

export interface QueuedOperation {
  clientId: string;
  kind: "sale" | "expense";
  date: string;
  label: string;
  categoryId: string;
  amount: number;
  queuedAt: string;
}

const STORAGE_KEY = "fiscam.offline.queue.v1";
const EVENT = "fiscam:queue-change";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function listQueue(): QueuedOperation[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as QueuedOperation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(items: QueuedOperation[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT));
}

export function enqueueOperation(
  kind: "sale" | "expense",
  input: SaleInput | (ExpenseInput & { sourceInvoiceId?: string }),
): QueuedOperation {
  const item: QueuedOperation = {
    clientId:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `offline-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    kind,
    date: input.date,
    label: input.label,
    categoryId: input.categoryId,
    amount: input.amount,
    queuedAt: new Date().toISOString(),
  };
  writeQueue([...listQueue(), item]);
  return item;
}

export function removeFromQueue(clientIds: string[]): void {
  const ids = new Set(clientIds);
  writeQueue(listQueue().filter((item) => !ids.has(item.clientId)));
}

export function subscribeToQueue(callback: () => void): () => void {
  if (!isBrowser()) return () => undefined;
  const handler = () => callback();
  window.addEventListener(EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
