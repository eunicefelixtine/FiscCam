import type { AuditLog, ExpenseOperation, Invoice, SaleOperation } from "@/lib/domain/types";
import type { SupervisionPayment, SupervisionReminder, SupervisionUser } from "@/lib/domain/supervision";
import { seedRuleSets } from "./rules";

export interface FiscalDatabase {
  ruleSets: ReturnType<typeof seedRuleSets>;
  sales: SaleOperation[];
  expenses: ExpenseOperation[];
  invoices: Invoice[];
  auditLogs: AuditLog[];
  /** Référentiels de supervision (BF-44) alimentés par les autres lots. */
  users: SupervisionUser[];
  reminders: SupervisionReminder[];
  payments: SupervisionPayment[];
  seededAt: string;
}

/** Données de démonstration, marquées comme telles dans l'interface. */
export function createSeedDatabase(): FiscalDatabase {
  const now = new Date("2026-11-20T10:00:00.000Z");

  const sales: SaleOperation[] = [
    ["2026-01-12", "Ventes du mois — boutique", "vente_marchandises", 1_450_000],
    ["2026-02-10", "Ventes du mois — boutique", "vente_marchandises", 1_230_000],
    ["2026-03-09", "Ventes du mois — boutique", "vente_marchandises", 1_680_000],
    ["2026-04-11", "Ventes du mois — boutique", "vente_marchandises", 1_510_000],
    ["2026-05-08", "Ventes du mois — boutique", "vente_marchandises", 1_720_000],
    ["2026-06-10", "Ventes du mois — boutique", "vente_marchandises", 1_640_000],
    ["2026-07-09", "Ventes du mois — boutique", "vente_marchandises", 1_890_000],
    ["2026-08-11", "Ventes du mois — boutique", "vente_marchandises", 1_760_000],
    ["2026-09-10", "Ventes du mois — boutique", "vente_marchandises", 1_590_000],
    ["2026-10-09", "Ventes du mois — boutique", "vente_marchandises", 1_830_000],
    ["2026-11-06", "Ventes du mois — boutique", "vente_marchandises", 1_950_000],
    ["2026-03-15", "Réparation de téléphones", "prestation_services", 180_000],
    ["2026-07-21", "Livraison pour un client", "prestation_services", 95_000],
  ].map(([date, label, categoryId, amount], index) => ({
    id: `sale-seed-${index + 1}`,
    clientId: `seed-sale-${index + 1}`,
    date: date as string,
    label: label as string,
    categoryId: categoryId as string,
    amount: amount as number,
    createdAt: `${date}T09:00:00.000Z`,
    syncedFromOffline: index === 10,
  }));

  const expenses: ExpenseOperation[] = [
    ["2026-01-08", "Réassort tissus", "achat_marchandises", 760_000],
    ["2026-01-05", "Loyer boutique janvier", "loyer", 120_000],
    ["2026-02-06", "Réassort tissus", "achat_marchandises", 640_000],
    ["2026-02-05", "Loyer boutique février", "loyer", 120_000],
    ["2026-03-04", "Facture ENEO", "eau_electricite", 48_000],
    ["2026-04-07", "Carburant livraisons", "carburant", 65_000],
    ["2026-05-06", "Réassort tissus", "achat_marchandises", 810_000],
    ["2026-06-03", "Fournitures caisse", "fournitures", 22_000],
    ["2026-07-08", "Transport Douala–Yaoundé", "transport", 75_000],
    ["2026-08-05", "Abonnement téléphone", "telecom", 25_000],
    ["2026-08-19", "Amende de stationnement", "amendes", 15_000],
    ["2026-09-09", "Réassort tissus", "achat_marchandises", 705_000],
    ["2026-10-07", "Loyer boutique octobre", "loyer", 120_000],
  ].map(([date, label, categoryId, amount], index) => ({
    id: `expense-seed-${index + 1}`,
    clientId: `seed-expense-${index + 1}`,
    date: date as string,
    label: label as string,
    categoryId: categoryId as string,
    amount: amount as number,
    createdAt: `${date}T10:00:00.000Z`,
    syncedFromOffline: false,
  }));

  const invoices: Invoice[] = [
    {
      id: "invoice-seed-1",
      number: "FC-2026-0001",
      clientName: "Boutique Sarah",
      clientPhone: "+237 6 55 00 00 01",
      date: "2026-09-18",
      lines: [
        { id: "l1", description: "Pagne wax (6 yards)", quantity: 10, unitPriceHT: 12_000 },
        { id: "l2", description: "Frais de livraison", quantity: 1, unitPriceHT: 5_000 },
      ],
      tvaRate: 0.1925,
      exempt: false,
      totalHT: 125_000,
      tvaAmount: 24_063,
      totalTTC: 149_063,
      createdAt: "2026-09-18T11:00:00.000Z",
    },
    {
      id: "invoice-seed-2",
      number: "FC-2026-0002",
      clientName: "Atelier Ngo",
      date: "2026-10-02",
      lines: [{ id: "l1", description: "Tissu brodé (mètre)", quantity: 25, unitPriceHT: 4_500 }],
      tvaRate: 0.1925,
      exempt: false,
      totalHT: 112_500,
      tvaAmount: 21_656,
      totalTTC: 134_156,
      createdAt: "2026-10-02T09:30:00.000Z",
    },
  ];

  const users: SupervisionUser[] = [
    ["u1", "+237 6 70 00 00 01", "Douala", "IGS", "active"],
    ["u2", "+237 6 70 00 00 02", "Yaoundé", "REEL_SIMPLIFIE", "active"],
    ["u3", "+237 6 70 00 00 03", "Douala", "IGS", "active"],
    ["u4", "+237 6 70 00 00 04", "Bafoussam", "IGS", "suspended"],
    ["u5", "+237 6 70 00 00 05", "Bamenda", "REEL_SIMPLIFIE", "active"],
    ["u6", "+237 6 70 00 00 06", "Douala", "IGS", "active"],
    ["u7", "+237 6 70 00 00 07", "Garoua", "IGS", "active"],
    ["u8", "+237 6 70 00 00 08", "Buea", "REEL", "active"],
    ["u9", "+237 6 70 00 00 09", "Kribi", "IGS", "active"],
    ["u10", "+237 6 70 00 00 10", "Bertoua", "IGS", "active"],
    ["u11", "+237 6 70 00 00 11", "Yaoundé", "IGS", "active"],
    ["u12", "+237 6 70 00 00 12", "Douala", "REEL_SIMPLIFIE", "active"],
  ].map(([id, phone, city, regime, status], index) => ({
    id: id as string,
    phone: phone as string,
    city: city as string,
    regime: regime as SupervisionUser["regime"],
    status: status as SupervisionUser["status"],
    createdAt: new Date(now.getTime() - (index + 1) * 9 * 24 * 3600 * 1000).toISOString(),
  }));

  const channels: SupervisionReminder["channel"][] = ["sms", "push", "whatsapp"];
  const reminders: SupervisionReminder[] = Array.from({ length: 36 }, (_, index) => ({
    id: `reminder-seed-${index + 1}`,
    channel: channels[index % channels.length],
    status: index % 11 === 0 ? "failed" : index % 7 === 0 ? "pending" : "sent",
    sentAt: new Date(now.getTime() - index * 12 * 3600 * 1000).toISOString(),
  }));

  const payments: SupervisionPayment[] = Array.from({ length: 18 }, (_, index) => ({
    id: `payment-seed-${index + 1}`,
    amount: [30_000, 90_000, 250_000, 120_000, 600_000][index % 5],
    date: new Date(now.getTime() - index * 7 * 24 * 3600 * 1000).toISOString(),
  }));

  const auditLogs: AuditLog[] = [
    {
      id: "audit-seed-1",
      actor: "admin@fiscam.cm",
      action: "rules.create",
      entity: "TaxRuleSet",
      entityId: "rules-2026-v1",
      detail: "Création du jeu de règles 2026 v1 (statut brouillon).",
      createdAt: "2026-01-15T09:00:00.000Z",
    },
  ];

  return {
    ruleSets: seedRuleSets(),
    sales,
    expenses,
    invoices,
    auditLogs,
    users,
    reminders,
    payments,
    seededAt: now.toISOString(),
  };
}
