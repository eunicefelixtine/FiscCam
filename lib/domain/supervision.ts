import type { Regime } from "./types";

export interface SupervisionUser {
  id: string;
  phone: string;
  city: string;
  regime: Regime;
  status: "active" | "suspended";
  createdAt: string;
}

export interface SupervisionReminder {
  id: string;
  channel: "sms" | "push" | "whatsapp" | "email";
  status: "sent" | "failed" | "pending";
  sentAt: string;
}

export interface SupervisionPayment {
  id: string;
  amount: number;
  date: string;
  /** Contrat d'intégration avec les lots FOKAM Wilfried (obligations) & SEUMEGNE Arielle (paiements). */
  obligationId?: string;
  establishmentId?: string;
  merchantId?: string;
  method?: string;
  reference?: string;
}

export interface SupervisionInput {
  users: SupervisionUser[];
  reminders: SupervisionReminder[];
  payments: SupervisionPayment[];
  operations: { createdAt: string }[];
  invoices: { totalTTC: number; date: string }[];
}

export interface SupervisionMetrics {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  newUsers30d: number;
  usersByRegime: { regime: Regime; count: number }[];
  paymentsCount: number;
  paymentsTotal: number;
  remindersSent: number;
  remindersFailed: number;
  remindersByChannel: { channel: string; count: number }[];
  invoiceCount: number;
  invoiceTotal: number;
  operations30d: number;
}

/** Agrège les indicateurs du tableau de supervision (BF-44). */
export function computeSupervisionMetrics(input: SupervisionInput, now = new Date()): SupervisionMetrics {
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 3600 * 1000).toISOString();

  const usersByRegimeMap = new Map<Regime, number>();
  for (const user of input.users) {
    usersByRegimeMap.set(user.regime, (usersByRegimeMap.get(user.regime) ?? 0) + 1);
  }

  const remindersByChannelMap = new Map<string, number>();
  for (const reminder of input.reminders) {
    if (reminder.status === "sent") {
      remindersByChannelMap.set(reminder.channel, (remindersByChannelMap.get(reminder.channel) ?? 0) + 1);
    }
  }

  return {
    totalUsers: input.users.length,
    activeUsers: input.users.filter((user) => user.status === "active").length,
    suspendedUsers: input.users.filter((user) => user.status === "suspended").length,
    newUsers30d: input.users.filter((user) => user.createdAt >= thirtyDaysAgo).length,
    usersByRegime: [...usersByRegimeMap.entries()]
      .map(([regime, count]) => ({ regime, count }))
      .sort((a, b) => b.count - a.count),
    paymentsCount: input.payments.length,
    paymentsTotal: input.payments.reduce((sum, payment) => sum + payment.amount, 0),
    remindersSent: input.reminders.filter((reminder) => reminder.status === "sent").length,
    remindersFailed: input.reminders.filter((reminder) => reminder.status === "failed").length,
    remindersByChannel: [...remindersByChannelMap.entries()]
      .map(([channel, count]) => ({ channel, count }))
      .sort((a, b) => b.count - a.count),
    invoiceCount: input.invoices.length,
    invoiceTotal: input.invoices.reduce((sum, invoice) => sum + invoice.totalTTC, 0),
    operations30d: input.operations.filter((operation) => operation.createdAt >= thirtyDaysAgo).length,
  };
}

/** Export CSV du tableau de supervision (BF-44, exploitation). */
export function supervisionToCsv(metrics: SupervisionMetrics): string {
  const rows: string[][] = [
    ["indicateur", "valeur"],
    ["utilisateurs_total", String(metrics.totalUsers)],
    ["utilisateurs_actifs", String(metrics.activeUsers)],
    ["utilisateurs_suspendus", String(metrics.suspendedUsers)],
    ["nouveaux_30j", String(metrics.newUsers30d)],
    ["paiements_nombre", String(metrics.paymentsCount)],
    ["paiements_montant_xaf", String(metrics.paymentsTotal)],
    ["rappels_envoyes", String(metrics.remindersSent)],
    ["rappels_echecs", String(metrics.remindersFailed)],
    ["factures_nombre", String(metrics.invoiceCount)],
    ["factures_montant_xaf", String(metrics.invoiceTotal)],
    ["operations_30j", String(metrics.operations30d)],
  ];
  for (const { regime, count } of metrics.usersByRegime) {
    rows.push([`regime_${regime.toLowerCase()}`, String(count)]);
  }
  return rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n");
}
