export interface QueuedPayment {
  clientId: string;
  data: Record<string, unknown>;
  queuedAt: string;
}

const KEY = "fiscam:payments-offline";

export function queuePayment(data: Record<string, unknown>): void {
  if (typeof localStorage === "undefined") return;
  const items = getQueuedPayments();
  items.push({
    clientId: crypto.randomUUID(),
    data,
    queuedAt: new Date().toISOString(),
  });
  localStorage.setItem(KEY, JSON.stringify(items));
}

export function getQueuedPayments(): QueuedPayment[] {
  if (typeof localStorage === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as QueuedPayment[];
  } catch {
    return [];
  }
}

export function clearQueuedPayment(clientId: string): void {
  if (typeof localStorage === "undefined") return;
  const items = getQueuedPayments().filter((item) => item.clientId !== clientId);
  localStorage.setItem(KEY, JSON.stringify(items));
}
