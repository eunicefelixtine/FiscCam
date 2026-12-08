import type {
  AccountUser,
  AuditLog,
  BroadcastMessage,
  Establishment,
  ExpenseOperation,
  Invoice,
  MerchantMembership,
  MerchantProfile,
  OtpChallenge,
  ProfileChangeRecord,
  ReminderDispatchRecord,
  SaleOperation,
  TaxObligation,
  UserNotification,
  UserSession,
} from "@/lib/domain/types";
import type { SupervisionPayment, SupervisionReminder, SupervisionUser } from "@/lib/domain/supervision";
import { seedRuleSets } from "./rules";

export interface FiscalDatabase {
  ruleSets: ReturnType<typeof seedRuleSets>;
  sales: SaleOperation[];
  expenses: ExpenseOperation[];
  invoices: Invoice[];
  auditLogs: AuditLog[];
  /** Référentiels de supervision (BF-44) alimentés par les lots Comptes et Paiements. */
  users: SupervisionUser[];
  reminders: SupervisionReminder[];
  payments: SupervisionPayment[];
  /** Collections du lot FOKAM Wilfried (BF-01 à BF-15, BF-42, BF-43). */
  accounts: AccountUser[];
  otpChallenges: OtpChallenge[];
  sessions: UserSession[];
  merchants: MerchantProfile[];
  establishments: Establishment[];
  memberships: MerchantMembership[];
  profileHistory: ProfileChangeRecord[];
  obligations: TaxObligation[];
  reminderLogs: ReminderDispatchRecord[];
  broadcasts: BroadcastMessage[];
  notifications: UserNotification[];
  seededAt: string;
}

/** Données de démonstration, marquées comme telles dans l'interface. */
export function createSeedDatabase(): FiscalDatabase {
  const now = new Date("2026-12-06T10:00:00.000Z");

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

  const accounts: AccountUser[] = [
    {
      id: "u1",
      phone: "+237 670 00 00 01",
      fullName: "Amadou Foka (Propriétaire)",
      role: "OWNER",
      locale: "fr",
      status: "active",
      city: "Douala",
      regime: "IGS",
      merchantId: "m1",
      reminderPreferences: { sms: true, push: true, whatsapp: true, whatsappPhone: "+237 670 00 00 01" },
      createdAt: new Date(now.getTime() - 9 * 24 * 3600 * 1000).toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: "u2",
      phone: "+237 670 00 00 20",
      fullName: "Marie-Claire Ngo (Comptable)",
      role: "ACCOUNTANT",
      locale: "fr",
      status: "active",
      city: "Douala",
      regime: "IGS",
      merchantId: "m1",
      reminderPreferences: { sms: true, push: true, whatsapp: false },
      createdAt: new Date(now.getTime() - 18 * 24 * 3600 * 1000).toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: "u3",
      phone: "+237 670 00 00 30",
      fullName: "Jean-Paul Mbarga (Caissier)",
      role: "CASHIER",
      locale: "fr",
      status: "active",
      city: "Douala",
      regime: "IGS",
      merchantId: "m1",
      reminderPreferences: { sms: false, push: true, whatsapp: false },
      createdAt: new Date(now.getTime() - 27 * 24 * 3600 * 1000).toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: "u99",
      phone: "+237 670 00 00 99",
      fullName: "Eunice Admin",
      role: "ADMIN",
      locale: "fr",
      status: "active",
      city: "Yaoundé",
      regime: "IGS",
      reminderPreferences: { sms: true, push: true, whatsapp: false },
      createdAt: new Date(now.getTime() - 45 * 24 * 3600 * 1000).toISOString(),
      updatedAt: now.toISOString(),
    },
    ...(
      [
        ["u4", "+237 670 00 00 04", "Établissements Tamo", "Bafoussam", "IGS", "suspended"],
        ["u5", "+237 670 00 00 05", "Quincaillerie Bamenda", "Bamenda", "REEL_SIMPLIFIE", "active"],
        ["u6", "+237 670 00 00 06", "Boutique Bonanjo", "Douala", "IGS", "active"],
        ["u7", "+237 670 00 00 07", "Épicerie du Nord", "Garoua", "IGS", "active"],
        ["u8", "+237 670 00 00 08", "Buea Tech SARL", "Buea", "REEL", "active"],
        ["u9", "+237 670 00 00 09", "Poissonnerie Kribi", "Kribi", "IGS", "active"],
        ["u10", "+237 670 00 00 10", "Comptoir Bertoua", "Bertoua", "IGS", "active"],
        ["u11", "+237 670 00 00 11", "Atelier Mfoundi", "Yaoundé", "IGS", "active"],
        ["u12", "+237 670 00 00 12", "Dépôt Akwa Nord", "Douala", "REEL_SIMPLIFIE", "active"],
      ] as const
    ).map(([id, phone, fullName, city, regime, status], index) => ({
      id,
      phone,
      fullName,
      role: "OWNER" as const,
      locale: "fr" as const,
      status,
      suspendedReason: status === "suspended" ? "NIU en cours de régularisation" : undefined,
      suspendedAt: status === "suspended" ? "2026-11-10T09:00:00.000Z" : undefined,
      suspendedBy: status === "suspended" ? "admin@fiscam.cm" : undefined,
      city,
      regime,
      reminderPreferences: { sms: true, push: true, whatsapp: false },
      createdAt: new Date(now.getTime() - (index + 4) * 9 * 24 * 3600 * 1000).toISOString(),
      updatedAt: now.toISOString(),
    })),
  ];

  const users: SupervisionUser[] = accounts.map((acc) => ({
    id: acc.id,
    phone: acc.phone,
    city: acc.city,
    regime: acc.regime,
    status: acc.status,
    createdAt: acc.createdAt,
  }));

  const merchants: MerchantProfile[] = [
    {
      id: "m1",
      ownerUserId: "u1",
      name: "Boutique Foka & Fils",
      niu: "P012345678901A",
      activity: "Commerce général & tissus",
      city: "Douala",
      taxOffice: "CDI Douala 1 — Akwa",
      regime: "IGS",
      estimatedAnnualTurnover: 8_500_000,
      createdAt: "2026-01-10T08:00:00.000Z",
      updatedAt: now.toISOString(),
    },
  ];

  const establishments: Establishment[] = [
    {
      id: "est-1",
      merchantId: "m1",
      name: "Boutique Akwa (Siège)",
      code: "DLA-01",
      activity: "Commerce général & tissus",
      city: "Douala",
      taxOffice: "CDI Douala 1 — Akwa",
      address: "Rue Castelnau, Akwa, Douala",
      isPrimary: true,
      createdAt: "2026-01-10T08:00:00.000Z",
      updatedAt: now.toISOString(),
    },
    {
      id: "est-2",
      merchantId: "m1",
      name: "Point de vente Mokolo",
      code: "YDE-02",
      activity: "Vente au détail de pagnes",
      city: "Yaoundé",
      taxOffice: "CDI Yaoundé 2 — Mokolo",
      address: "Marché Mokolo, Yaoundé",
      isPrimary: false,
      createdAt: "2026-04-12T08:00:00.000Z",
      updatedAt: now.toISOString(),
    },
  ];

  const memberships: MerchantMembership[] = [
    {
      id: "mem-1",
      merchantId: "m1",
      userId: "u1",
      role: "OWNER",
      invitedBy: "system",
      status: "active",
      createdAt: "2026-01-10T08:00:00.000Z",
    },
    {
      id: "mem-2",
      merchantId: "m1",
      userId: "u2",
      role: "ACCOUNTANT",
      invitedBy: "Amadou Foka",
      status: "active",
      createdAt: "2026-02-01T08:00:00.000Z",
    },
    {
      id: "mem-3",
      merchantId: "m1",
      userId: "u3",
      role: "CASHIER",
      invitedBy: "Amadou Foka",
      status: "active",
      createdAt: "2026-03-15T08:00:00.000Z",
    },
  ];

  const profileHistory: ProfileChangeRecord[] = [
    {
      id: "ph-seed-1",
      merchantId: "m1",
      actor: "Amadou Foka (+237 670 00 00 01)",
      changedFields: {
        estimatedAnnualTurnover: { before: "6500000", after: "8500000" },
      },
      createdAt: "2026-06-15T14:20:00.000Z",
    },
  ];

  const obligations: TaxObligation[] = [
    {
      id: "obl-1",
      merchantId: "m1",
      establishmentId: "est-1",
      taxType: "PATENTE",
      titleFr: "Contribution des patentes 2026 — Boutique Akwa",
      titleEn: "Business licence (Patente) 2026 — Akwa Shop",
      periodLabel: "2026",
      fiscalYear: 2026,
      dueDate: "2026-02-28",
      estimatedAmount: 62_500,
      regime: "IGS",
      source: "generated",
      ruleSetId: "rules-2026-v1",
      ruleVersion: 1,
      ruleStatus: "draft",
      ruleSource: "Projet de loi de finances 2026 — barème provisoire à valider",
      ruleSourceDate: "2026-01-01",
      notes: "Référence estimation : 25 % du forfait IGS indicatif.",
      createdAt: "2026-01-15T09:00:00.000Z",
      updatedAt: "2026-02-20T10:00:00.000Z",
    },
    {
      id: "obl-2",
      merchantId: "m1",
      establishmentId: "est-1",
      taxType: "IGS",
      titleFr: "Impôt Général Synthétique (IGS) 2026 — Boutique Akwa",
      titleEn: "General Synthetic Tax (IGS) 2026 — Akwa Shop",
      periodLabel: "2026",
      fiscalYear: 2026,
      dueDate: "2026-04-30",
      estimatedAmount: 250_000,
      regime: "IGS",
      source: "generated",
      ruleSetId: "rules-2026-v1",
      ruleVersion: 1,
      ruleStatus: "draft",
      ruleSource: "Projet de loi de finances 2026 — barème provisoire à valider",
      ruleSourceDate: "2026-01-01",
      notes: "Tranche 5 000 001 – 10 000 000 FCFA.",
      createdAt: "2026-01-15T09:00:00.000Z",
      updatedAt: "2026-04-28T11:00:00.000Z",
    },
    {
      id: "obl-3",
      merchantId: "m1",
      establishmentId: "est-2",
      taxType: "TAXE_COMMUNALE",
      titleFr: "Taxe communale d'occupation T4 — Mokolo",
      titleEn: "Q4 Municipal stall tax — Mokolo",
      periodLabel: "T4 2026",
      fiscalYear: 2026,
      dueDate: "2026-12-13",
      estimatedAmount: 45_000,
      regime: "IGS",
      source: "manual",
      notes: "Acompte versé auprès du receveur municipal (palier J-7 le 2026-12-06).",
      createdAt: "2026-10-01T09:00:00.000Z",
      updatedAt: "2026-11-28T15:00:00.000Z",
    },
    {
      id: "obl-4",
      merchantId: "m1",
      establishmentId: "est-1",
      taxType: "TAXE_COMMUNALE",
      titleFr: "Droit d'enseigne commerciale — Akwa",
      titleEn: "Commercial signboard fee — Akwa",
      periodLabel: "12/2026",
      fiscalYear: 2026,
      dueDate: "2026-12-09",
      estimatedAmount: 30_000,
      regime: "IGS",
      source: "manual",
      notes: "À régler à la Communauté Urbaine de Douala (palier J-3 le 2026-12-06).",
      createdAt: "2026-11-05T09:00:00.000Z",
      updatedAt: "2026-11-05T09:00:00.000Z",
    },
    {
      id: "obl-5",
      merchantId: "m1",
      establishmentId: "est-2",
      taxType: "IGS",
      titleFr: "Impôt Général Synthétique (IGS) 2027 — Mokolo",
      titleEn: "General Synthetic Tax (IGS) 2027 — Mokolo",
      periodLabel: "2027",
      fiscalYear: 2027,
      dueDate: "2027-04-30",
      estimatedAmount: 250_000,
      regime: "IGS",
      source: "generated",
      ruleSetId: "rules-2026-v1",
      ruleVersion: 1,
      ruleStatus: "draft",
      ruleSource: "Projet de loi de finances 2026 — barème provisoire à valider",
      ruleSourceDate: "2026-01-01",
      notes: "Échéance prévisionnelle 2027.",
      createdAt: "2026-12-01T09:00:00.000Z",
      updatedAt: "2026-12-01T09:00:00.000Z",
    },
    {
      id: "obl-6",
      merchantId: "m1",
      establishmentId: "est-1",
      taxType: "TAXE_COMMUNALE",
      titleFr: "Taxe d'hygiène et salubrité — Akwa",
      titleEn: "Sanitation & hygiene fee — Akwa",
      periodLabel: "12/2026",
      fiscalYear: 2026,
      dueDate: "2026-12-05",
      estimatedAmount: 25_000,
      regime: "IGS",
      source: "manual",
      notes: "Échéance échue la veille (déclenche l'alerte J+1).",
      createdAt: "2026-11-10T09:00:00.000Z",
      updatedAt: "2026-11-10T09:00:00.000Z",
    },
  ];

  const payments: SupervisionPayment[] = [
    {
      id: "payment-seed-1",
      merchantId: "m1",
      obligationId: "obl-1",
      establishmentId: "est-1",
      amount: 62_500,
      date: "2026-02-20",
      method: "Mobile Money (MTN MoMo)",
      reference: "MOMO-2026-0220-01",
    },
    {
      id: "payment-seed-2",
      merchantId: "m1",
      obligationId: "obl-2",
      establishmentId: "est-1",
      amount: 150_000,
      date: "2026-04-28",
      method: "Virement bancaire",
      reference: "VIR-2026-0428-09",
    },
    {
      id: "payment-seed-3",
      merchantId: "m1",
      obligationId: "obl-3",
      establishmentId: "est-2",
      amount: 20_000,
      date: "2026-11-28",
      method: "Espèces (recette municipale)",
      reference: "REC-MOK-1128",
    },
    ...Array.from({ length: 12 }, (_, index) => ({
      id: `payment-seed-${index + 4}`,
      amount: [30_000, 90_000, 250_000, 120_000, 600_000][index % 5],
      date: new Date(now.getTime() - (index + 2) * 7 * 24 * 3600 * 1000).toISOString().slice(0, 10),
    })),
  ];

  const channels: SupervisionReminder["channel"][] = ["sms", "push", "whatsapp"];
  const reminderLogs: ReminderDispatchRecord[] = [
    {
      id: "rem-log-1",
      dedupeKey: "obl-2:J-7:sms",
      userId: "u1",
      merchantId: "m1",
      obligationId: "obl-2",
      tier: "J-7",
      channel: "sms",
      status: "sent",
      messageFr: "Échéance dans 7 jour(s) (30 avr. 2026) pour « Impôt Général Synthétique (IGS) 2026 ».",
      messageEn: "Due in 7 day(s) (30 Apr 2026) for \"General Synthetic Tax (IGS) 2026\".",
      provider: "sandbox-sms",
      externalId: "sbx-seed-01",
      sentAt: "2026-04-23T08:00:00.000Z",
      createdAt: "2026-04-23T08:00:00.000Z",
    },
    {
      id: "rem-log-2",
      dedupeKey: "obl-2:J-7:whatsapp",
      userId: "u1",
      merchantId: "m1",
      obligationId: "obl-2",
      tier: "J-7",
      channel: "whatsapp",
      status: "sent",
      messageFr: "Échéance dans 7 jour(s) (30 avr. 2026) pour « Impôt Général Synthétique (IGS) 2026 ».",
      messageEn: "Due in 7 day(s) (30 Apr 2026) for \"General Synthetic Tax (IGS) 2026\".",
      provider: "sandbox-whatsapp",
      externalId: "sbx-seed-02",
      sentAt: "2026-04-23T08:00:00.000Z",
      createdAt: "2026-04-23T08:00:00.000Z",
    },
  ];

  const reminders: SupervisionReminder[] = [
    ...reminderLogs.map((log) => ({
      id: log.id,
      channel: log.channel,
      status: log.status,
      sentAt: log.sentAt,
    })),
    ...Array.from({ length: 24 }, (_, index) => ({
      id: `reminder-seed-${index + 1}`,
      channel: channels[index % channels.length],
      status: (index % 11 === 0 ? "failed" : index % 7 === 0 ? "pending" : "sent") as SupervisionReminder["status"],
      sentAt: new Date(now.getTime() - (index + 1) * 12 * 3600 * 1000).toISOString(),
    })),
  ];

  const broadcasts: BroadcastMessage[] = [
    {
      id: "bc-seed-1",
      title: "Rappel échéances de fin d'année",
      body: "Pensez à vérifier vos taxes communales et acomptes avant le 15 décembre et à conserver vos quittances.",
      channels: ["in_app", "sms"],
      target: { scope: "all" },
      recipientCount: 12,
      sentCount: 12,
      failedCount: 0,
      createdBy: "admin@fiscam.cm",
      createdAt: "2026-12-01T08:30:00.000Z",
    },
  ];

  const notifications: UserNotification[] = [
    {
      id: "notif-seed-1",
      userId: "u1",
      kind: "broadcast",
      titleFr: "Rappel échéances de fin d'année",
      titleEn: "Rappel échéances de fin d'année",
      bodyFr: "Pensez à vérifier vos taxes communales et acomptes avant le 15 décembre et à conserver vos quittances.",
      bodyEn: "Pensez à vérifier vos taxes communales et acomptes avant le 15 décembre et à conserver vos quittances.",
      channel: "in_app",
      broadcastId: "bc-seed-1",
      createdAt: "2026-12-01T08:30:00.000Z",
    },
  ];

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
    {
      id: "audit-seed-2",
      actor: "admin@fiscam.cm",
      action: "user.suspend",
      entity: "User",
      entityId: "u4",
      detail: "Suspension du compte +237 670 00 00 04 : NIU en cours de régularisation.",
      createdAt: "2026-11-10T09:00:00.000Z",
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
    accounts,
    otpChallenges: [],
    sessions: [],
    merchants,
    establishments,
    memberships,
    profileHistory,
    obligations,
    reminderLogs,
    broadcasts,
    notifications,
    seededAt: now.toISOString(),
  };
}
