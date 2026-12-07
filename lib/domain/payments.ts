import type { Obligation, ObligationStatus, Payment } from "./types";

export function activePayments(payments: Payment[]): Payment[] {
  return payments.filter((payment) => payment.status === "recorded");
}

export function paidForObligation(obligationId: string, payments: Payment[]): number {
  return activePayments(payments)
    .filter((payment) => payment.obligationId === obligationId)
    .reduce((sum, payment) => sum + payment.amount, 0);
}

export function recalculerObligation(
  obligation: Obligation,
  payments: Payment[],
  now = new Date(),
): Obligation {
  const paid = paidForObligation(obligation.id, payments);
  const balance = Math.max(0, obligation.amountDue - paid);
  let status: ObligationStatus;

  if (obligation.status === "cancelled") {
    status = "cancelled";
  } else if (paid >= obligation.amountDue) {
    status = "paid";
  } else if (obligation.dueDate < now.toISOString().slice(0, 10)) {
    status = "late";
  } else if (paid > 0) {
    status = "partially_paid";
  } else {
    status = "due";
  }

  return {
    ...obligation,
    status,
    updatedAt: now.toISOString(),
  };
}

export function obligationSummary(obligations: Obligation[], payments: Payment[]) {
  const recalculated = obligations.map((obligation) => recalculerObligation(obligation, payments));
  const totalDue = recalculated.reduce((sum, obligation) => sum + obligation.amountDue, 0);
  const totalPaid = activePayments(payments).reduce((sum, payment) => sum + payment.amount, 0);
  const remaining = Math.max(0, totalDue - totalPaid);
  const lateCount = recalculated.filter((obligation) => obligation.status === "late").length;

  const upcoming = recalculated
    .filter((obligation) => obligation.status !== "paid" && obligation.status !== "cancelled")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] ?? null;

  return { totalPaid, remaining, lateCount, nextDeadline: upcoming?.dueDate ?? null };
}

export function isDocumentExpiringSoon(expiresAt: string | undefined, now = new Date(), days = 30): boolean {
  if (!expiresAt) return false;
  const expiration = new Date(`${expiresAt}T23:59:59.999Z`);
  const limit = new Date(now);
  limit.setUTCDate(limit.getUTCDate() + days);
  return expiration >= now && expiration <= limit;
}
