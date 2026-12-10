import type {
  AccountUser,
  AuditLog,
  BroadcastMessage,
  Document,
  Establishment,
  ExpenseOperation,
  Invoice,
  MerchantMembership,
  MerchantProfile,
  Obligation,
  OtpChallenge,
  Payment,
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
  /** Obligations et paiements spécifiques à Arielle (BF-45). */
  arielleObligations: Obligation[];
  ariellePayments: Payment[];
  documents: Document[];
  seededAt: string;
}

/** Base initiale neutre : règles officielles uniquement, aucun compte ni donnée fictive. */
export function createEmptyDatabase(): FiscalDatabase {
  return {
    ruleSets: seedRuleSets(),
    sales: [],
    expenses: [],
    invoices: [],
    auditLogs: [],
    users: [],
    reminders: [],
    payments: [],
    accounts: [],
    otpChallenges: [],
    sessions: [],
    merchants: [],
    establishments: [],
    memberships: [],
    profileHistory: [],
    obligations: [],
    reminderLogs: [],
    broadcasts: [],
    notifications: [],
    arielleObligations: [],
    ariellePayments: [],
    documents: [],
    seededAt: new Date().toISOString(),
  };
}

/** Base de démonstration, utilisée uniquement pour les tests ou sur demande explicite. */
export function createInitialDatabase(): FiscalDatabase {
  return process.env.FISCAM_SEED_DEMO === "1"
    ? createSeedDatabase()
    : createEmptyDatabase();
}

/** Jeu de démonstration complet, réservé aux tests et aux environnements de prévisualisation. */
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
      email: "amadou.foka@example.cm",
      role: "OWNER",
      locale: "fr",
      status: "active",
      city: "Douala",
      regime: "IGS",
      merchantId: "m1",
      reminderPreferences: { sms: true, push: true, whatsapp: true, email: true, whatsappPhone: "+237 670 00 00 01" },
      createdAt: new Date(now.getTime() - 9 * 24 * 3600 * 1000).toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: "u2",
      phone: "+237 670 00 00 20",
      fullName: "Marie-Claire Ngo (Comptable)",
      email: "marie-claire.ngo@example.cm",
      role: "ACCOUNTANT",
      locale: "fr",
      status: "active",
      city: "Douala",
      regime: "IGS",
      merchantId: "m1",
      reminderPreferences: { sms: true, push: true, whatsapp: false, email: true },
      createdAt: new Date(now.getTime() - 18 * 24 * 3600 * 1000).toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: "u3",
      phone: "+237 670 00 00 30",
      fullName: "Jean-Paul Mbarga (Caissier)",
      email: "jean-paul.mbarga@example.cm",
      role: "CASHIER",
      locale: "fr",
      status: "active",
      city: "Douala",
      regime: "IGS",
      merchantId: "m1",
      reminderPreferences: { sms: false, push: true, whatsapp: false, email: true },
      createdAt: new Date(now.getTime() - 27 * 24 * 3600 * 1000).toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: "u99",
      phone: "+237 670 00 00 99",
      fullName: "Administrateur FiscCam",
      email: "admin@fiscam.cm",
      role: "ADMIN",
      locale: "fr",
      status: "active",
      city: "Yaoundé",
      regime: "IGS",
      reminderPreferences: { sms: true, push: true, whatsapp: false, email: true },
      createdAt: new Date(now.getTime() - 45 * 24 * 3600 * 1000).toISOString(),
      updatedAt: now.toISOString(),
    },
    ...(
      [
        ["u4", "+237 670 00 00 04", "Établissements Tamo", "Bafoussam", "IGS", "suspended"],
        ["u5", "+237 670 00 00 05", "Quincaillerie Bamenda", "Bamenda", "IGS", "active"],
        ["u6", "+237 670 00 00 06", "Boutique Bonanjo", "Douala", "IGS", "active"],
        ["u7", "+237 670 00 00 07", "Épicerie du Nord", "Garoua", "IGS", "active"],
        ["u8", "+237 670 00 00 08", "Buea Tech SARL", "Buea", "REEL", "active"],
        ["u9", "+237 670 00 00 09", "Poissonnerie Kribi", "Kribi", "IGS", "active"],
        ["u10", "+237 670 00 00 10", "Comptoir Bertoua", "Bertoua", "IGS", "active"],
        ["u11", "+237 670 00 00 11", "Atelier Mfoundi", "Yaoundé", "IGS", "active"],
        ["u12", "+237 670 00 00 12", "Dépôt Akwa Nord", "Douala", "IGS", "active"],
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
      reminderPreferences: { sms: true, push: true, whatsapp: false, email: true },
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

  const ruleSource =
    "Loi n° 2024/020 du 23 décembre 2024 portant fiscalité locale (art. C 40), CGI 2026";
  const igsQuarterly = { ruleSetId: "rules-2026-v1", ruleVersion: 1, ruleStatus: "published" as const, ruleSource, ruleSourceDate: "2026-01-01" };
  const obligations: TaxObligation[] = [
    {
      id: "obl-igs-t1",
      merchantId: "m1",
      establishmentId: "est-1",
      taxType: "IGS",
      titleFr: "IGS 2026 — 1er versement trimestriel — Boutique Akwa",
      titleEn: "IGS 2026 — quarterly instalment 1 — Akwa Shop",
      periodLabel: "T1 2026",
      fiscalYear: 2026,
      dueDate: "2026-04-15",
      estimatedAmount: 82_500,
      regime: "IGS",
      source: "generated",
      ...igsQuarterly,
      notes:
        "Classe 7 (CA 5–10 M) : principal 300 000 FCFA + CAC 10 %, soit 330 000 FCFA/an répartis en 4 versements.",
      createdAt: "2026-01-15T09:00:00.000Z",
      updatedAt: "2026-04-15T10:00:00.000Z",
    },
    {
      id: "obl-igs-t2",
      merchantId: "m1",
      establishmentId: "est-1",
      taxType: "IGS",
      titleFr: "IGS 2026 — 2e versement trimestriel — Boutique Akwa",
      titleEn: "IGS 2026 — quarterly instalment 2 — Akwa Shop",
      periodLabel: "T2 2026",
      fiscalYear: 2026,
      dueDate: "2026-07-15",
      estimatedAmount: 82_500,
      regime: "IGS",
      source: "generated",
      ...igsQuarterly,
      notes: "Deuxième quart de l'IGS annuel estimé (330 000 FCFA).",
      createdAt: "2026-01-15T09:00:00.000Z",
      updatedAt: "2026-07-15T10:00:00.000Z",
    },
    {
      id: "obl-igs-t3",
      merchantId: "m1",
      establishmentId: "est-1",
      taxType: "IGS",
      titleFr: "IGS 2026 — 3e versement trimestriel — Boutique Akwa",
      titleEn: "IGS 2026 — quarterly instalment 3 — Akwa Shop",
      periodLabel: "T3 2026",
      fiscalYear: 2026,
      dueDate: "2026-10-15",
      estimatedAmount: 82_500,
      regime: "IGS",
      source: "generated",
      ...igsQuarterly,
      notes: "Troisième quart de l'IGS annuel estimé (330 000 FCFA).",
      createdAt: "2026-01-15T09:00:00.000Z",
      updatedAt: "2026-10-15T10:00:00.000Z",
    },
    {
      id: "obl-igs-t4",
      merchantId: "m1",
      establishmentId: "est-1",
      taxType: "IGS",
      titleFr: "IGS 2026 — 4e versement trimestriel — Boutique Akwa",
      titleEn: "IGS 2026 — quarterly instalment 4 — Akwa Shop",
      periodLabel: "T4 2026",
      fiscalYear: 2026,
      dueDate: "2027-01-15",
      estimatedAmount: 82_500,
      regime: "IGS",
      source: "generated",
      ...igsQuarterly,
      notes: "Dernier quart de l'IGS annuel estimé, exigible le 15 janvier 2027.",
      createdAt: "2026-01-15T09:00:00.000Z",
      updatedAt: "2026-10-15T10:00:00.000Z",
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

  const arielleObligations: Obligation[] = [
    { id: "obligation-igs-2026", taxType: "IGS", taxTypeLabelFr: "Impôt général synthétique", taxTypeLabelEn: "Synthetic General Tax", period: "2026", dueDate: "2026-04-15", amountDue: 82500, status: "late", createdAt: "2026-01-05T09:00:00Z", updatedAt: "2026-11-20T09:00:00Z" },
    { id: "obligation-tva-t3-2026", taxType: "TVA", taxTypeLabelFr: "Taxe sur la valeur ajoutée", taxTypeLabelEn: "Value Added Tax", period: "T3 2026", dueDate: "2026-11-15", amountDue: 180000, status: "partially_paid", createdAt: "2026-09-30T09:00:00Z", updatedAt: "2026-11-20T09:00:00Z" },
  ];

  const ariellePayments: Payment[] = [{ id: "payment-arielle-1", obligationId: "obligation-tva-t3-2026", amount: 60000, date: "2026-10-20", method: "bank", reference: "VIR-20261020-0042", status: "recorded", clientId: "seed-payment-arielle-1", createdAt: "2026-10-20T10:00:00Z", updatedAt: "2026-10-20T10:00:00Z" }];

  const documents: Document[] = [{ id: "document-seed-1", type: "patente", name: "Patente 2026", fileKey: "local/demo/patente-2026.pdf", fileName: "patente-2026.pdf", issuedAt: "2026-01-10", expiresAt: "2027-01-10", createdAt: "2026-01-10T10:00:00Z", updatedAt: "2026-01-10T10:00:00Z" }];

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

  const payments: SupervisionPayment[] = [];
  const reminders: SupervisionReminder[] = [];
  const reminderLogs: ReminderDispatchRecord[] = [];
  const broadcasts: BroadcastMessage[] = [];
  const notifications: UserNotification[] = [];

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
    arielleObligations,
    ariellePayments,
    documents,
    seededAt: now.toISOString(),
  };
}
