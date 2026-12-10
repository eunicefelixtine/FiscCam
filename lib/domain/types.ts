/**
 * Types du domaine fiscal partagés entre le serveur, l'interface et les tests.
 * Lot TSEFACK Klein — BF-27 à BF-34, BF-38 à BF-41, BF-44.
 *
 * Les montants sont exprimés en francs CFA (XAF) entiers : le XAF n'a pas de
 * sous-unité, on n'utilise donc jamais de flottants pour persister de l'argent.
 */

export type Locale = "fr" | "en";

export type Money = number;

/**
 * Régimes d'imposition en vigueur depuis la loi n° 2024/020 du 23 décembre 2024
 * (fiscalité locale) : l'IGS remplace l'impôt libératoire et le régime simplifié.
 * Il ne reste que l'IGS (CA < 50 M, ou < 30 M pour les professions libérales)
 * et le régime du réel (CA ≥ seuil, ou cas légaux particuliers).
 */
export type Regime = "IGS" | "REEL";

/** Barème IGS : montant annuel fixe par tranche de chiffre d'affaires. */
export interface TaxBracket {
  /** Borne supérieure de la tranche, incluse. `null` = dernière tranche. */
  upTo: number | null;
  /** Montant annuel d'impôt pour la tranche, en XAF. */
  amount: number;
  labelFr: string;
  labelEn: string;
}

export interface PenaltyParams {
  /** Taux de pénalité par mois de retard (0.05 = 5 %). */
  monthlyRate: number;
  /** Plafond de pénalité en proportion du principal (0.5 = 50 %). */
  maxRate: number;
  /** Jours de grâce après l'échéance avant application. */
  graceDays: number;
}

export type RuleStatus = "draft" | "published" | "archived";

/**
 * Jeu de règles fiscales versionné et paramétrable depuis le back-office.
 * Aucun taux ne doit être publié sans validation : `status = "draft"` porte
 * l'avertissement « barème provisoire » dans toute l'application.
 */
export interface TaxRuleSet {
  id: string;
  /** Année fiscale couverte. */
  year: number;
  /** Numéro de version croissant pour une même année. */
  version: number;
  status: RuleStatus;
  source: string;
  /** Date de référence de la loi de finances / du texte source (ISO). */
  sourceDate: string;
  notesFr: string;
  notesEn: string;
  /** Barème IGS officiel (art. C 40 de la loi 2024/020), montants hors CAC. */
  igsBrackets: TaxBracket[];
  /** Centimes additionnels communaux appliqués au principal IGS (0.10 = 10 %). */
  igsCacRate: number;
  /** Réduction IGS pour les adhérents d'un CGA (0.50 = −50 %, art. C 40 al. 2). */
  igsCgaReductionRate: number;
  /** Seuil IGS des professions libérales (30 M FCFA depuis la LF 2026). */
  igsProfessionalTurnoverThreshold: number;
  /** Taux d'impôt sur les sociétés du régime réel (0.25 = 25 %, hors CAC). */
  reelIsRate: number;
  /** Centimes additionnels communaux du régime réel (0.10 = 10 %). */
  reelCacRate: number;
  /** Acompte mensuel d'IS du régime réel (0.022 = 2,2 % du CA). */
  reelAdvanceRate: number;
  /** Taux de TVA (0.1925 = 19,25 %). */
  tvaRate: number;
  penalties: PenaltyParams;
  /** Échéances (jour/mois), modifiables sans toucher au code. */
  deadlines: {
    /** Déclaration annuelle IGS (15 avril par défaut). */
    igsDeclaration: { day: number; month: number };
    /** Premier versement trimestriel IGS (15 avril, puis juillet, octobre, janvier). */
    igsQuarterly: { day: number; month: number };
    /** Déclaration statistique et fiscale (DSF) des contribuables du réel. */
    dsfAnnual: { day: number; month: number };
  };
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaxEstimate {
  regime: Regime;
  turnover: Money;
  /** `null` lorsque le régime ne permet pas d'estimation automatique. */
  amount: Money | null;
  /** Principal IGS avant CGA et CAC ; `null` hors IGS. */
  principalAmount: Money | null;
  /** Montant de la réduction CGA appliquée. */
  cgaDiscount: Money;
  /** Montant des centimes additionnels communaux. */
  cacAmount: Money;
  /** Classe IGS (1 à 10), `null` hors IGS. */
  classNumber: number | null;
  cgaApplied: boolean;
  estimable: boolean;
  /** Régime légalement imposé lorsque le CA dépasse le seuil demandé. */
  regimeRequired: Regime | null;
  /** Explication lisible des paramètres appliqués. */
  methodFr: string;
  methodEn: string;
  bracket: TaxBracket | null;
  rate: number | null;
  ruleSetId: string;
  ruleVersion: number;
  ruleYear: number;
  ruleStatus: RuleStatus;
  source: string;
  sourceDate: string;
}

/* ------------------------------------------------------------------ */
/* Ventes, dépenses et factures (BF-31 à BF-34)                        */
/* ------------------------------------------------------------------ */

export type Deductibility = "full" | "partial" | "none";

export interface OperationCategory {
  id: string;
  kind: "sale" | "expense";
  labelFr: string;
  labelEn: string;
  deductibility: Deductibility;
  /** Part déductible lorsque `deductibility = "partial"`. */
  deductibleRate: number;
  noteFr?: string;
  noteEn?: string;
}

export interface SaleOperation {
  id: string;
  /** Identifiant généré côté client : sert à dédupliquer la synchronisation. */
  clientId: string;
  date: string;
  label: string;
  categoryId: string;
  amount: Money;
  createdAt: string;
  syncedFromOffline: boolean;
}

export interface ExpenseOperation {
  id: string;
  clientId: string;
  date: string;
  label: string;
  categoryId: string;
  amount: Money;
  createdAt: string;
  syncedFromOffline: boolean;
  /** Facture d'origine lorsque la dépense provient d'un scan OCR (BF-34). */
  sourceInvoiceId?: string;
}

export interface InvoiceLine {
  id: string;
  description: string;
  quantity: number;
  unitPriceHT: Money;
}

export interface Invoice {
  id: string;
  number: string;
  clientName: string;
  clientPhone?: string;
  date: string;
  lines: InvoiceLine[];
  tvaRate: number;
  exempt: boolean;
  totalHT: Money;
  tvaAmount: Money;
  totalTTC: Money;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  entity: string;
  entityId: string;
  /** Résumé lisible des changements. */
  detail: string;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Assistance (BF-38 à BF-40)                                          */
/* ------------------------------------------------------------------ */

export interface KnowledgeEntry {
  id: string;
  category: "compte" | "declaration" | "paiement" | "documents" | "controle";
  questionFr: string;
  questionEn: string;
  answerFr: string;
  answerEn: string;
  keywords: string[];
  sources: string[];
  /** Une fiche non validée n'est jamais servie par l'assistant (BF-39). */
  validated: boolean;
}

export interface GuideStep {
  fr: string;
  en: string;
}

export interface Guide {
  slug: string;
  titleFr: string;
  titleEn: string;
  summaryFr: string;
  summaryEn: string;
  steps: GuideStep[];
  sources: string[];
}

export interface TaxCenter {
  id: string;
  name: string;
  city: string;
  type: "centre_des_impots" | "cga";
  phone?: string;
  address: string;
  hoursFr: string;
  hoursEn: string;
}

export interface AssistantAnswer {
  matched: boolean;
  entryId: string | null;
  score: number;
  answerFr: string;
  answerEn: string;
  sources: string[];
  suggestions: { id: string; questionFr: string; questionEn: string }[];
}

/* ------------------------------------------------------------------ */
/* Comptes, profils, établissements et rôles (BF-01 à BF-06, BF-42)    */
/* ------------------------------------------------------------------ */

export type Role = "OWNER" | "ACCOUNTANT" | "CASHIER" | "ADMIN";

export type UserStatus = "active" | "suspended";

export type ReminderChannel = "sms" | "push" | "whatsapp" | "email";

export type ReminderTier = "J-7" | "J-3" | "J-1" | "J+1";

export interface ReminderPreferences {
  sms: boolean;
  push: boolean;
  whatsapp: boolean;
  email: boolean;
  whatsappPhone?: string;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  pushEndpoint?: string;
}

export interface AccountUser {
  id: string;
  phone: string;
  fullName: string;
  email?: string;
  role: Role;
  locale: Locale;
  status: UserStatus;
  suspendedReason?: string;
  suspendedAt?: string;
  suspendedBy?: string;
  city: string;
  regime: Regime;
  merchantId?: string;
  reminderPreferences: ReminderPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface UserNotification {
  id: string;
  userId: string;
  kind: "reminder" | "broadcast" | "system";
  titleFr: string;
  titleEn: string;
  bodyFr: string;
  bodyEn: string;
  channel: "in_app" | ReminderChannel;
  readAt?: string;
  relatedObligationId?: string;
  broadcastId?: string;
  createdAt: string;
}

export interface OtpChallenge {
  id: string;
  phone: string;
  codeHash: string;
  salt: string;
  expiresAt: string;
  attempts: number;
  maxAttempts: number;
  consumedAt?: string;
  createdAt: string;
}

export interface UserSession {
  id: string;
  userId: string;
  tokenHash: string;
  activeMerchantId?: string;
  activeEstablishmentId?: string;
  createdAt: string;
  expiresAt: string;
  revokedAt?: string;
}

export interface MerchantProfile {
  id: string;
  ownerUserId: string;
  name: string;
  niu: string;
  activity: string;
  city: string;
  taxOffice: string;
  regime: Regime;
  estimatedAnnualTurnover: Money;
  /** Adhérent d'un Centre de Gestion Agréé : IGS réduit de moitié (art. C 40). */
  cgaMember?: boolean;
  /** Profession libérale : seuil IGS de 30 M au lieu de 50 M (LF 2026). */
  isProfessional?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Establishment {
  id: string;
  merchantId: string;
  name: string;
  code?: string;
  activity: string;
  city: string;
  taxOffice: string;
  address?: string;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MerchantMembership {
  id: string;
  merchantId: string;
  userId: string;
  role: "OWNER" | "ACCOUNTANT" | "CASHIER";
  invitedBy: string;
  status: "active" | "revoked";
  createdAt: string;
}

export interface ProfileChangeRecord {
  id: string;
  merchantId: string;
  actor: string;
  changedFields: Record<string, { before: string | null; after: string | null }>;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Obligations fiscales, calendrier, rappels, messages (BF-07..15, 43) */
/* ------------------------------------------------------------------ */

export type ObligationStatus = "upcoming" | "due" | "partially_paid" | "paid" | "overdue" | "late" | "cancelled";

export type ObligationSource = "generated" | "manual";

export type TaxObligationType =
  | "IGS"
  | "REEL_MENSUEL"
  | "DSF_ANNUELLE"
  | "PATENTE"
  | "TAXE_COMMUNALE"
  | "AUTRE";

export interface TaxObligation {
  id: string;
  merchantId: string;
  establishmentId: string;
  taxType: TaxObligationType;
  titleFr: string;
  titleEn: string;
  periodLabel: string;
  fiscalYear: number;
  dueDate: string;
  estimatedAmount: Money;
  regime: Regime;
  source: ObligationSource;
  ruleSetId?: string;
  ruleVersion?: number;
  ruleStatus?: RuleStatus;
  ruleSource?: string;
  ruleSourceDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PenaltyEstimate {
  overdueDays: number;
  chargeableMonths: number;
  principalRemaining: Money;
  penaltyAmount: Money;
  monthlyRate: number;
  maxRate: number;
  graceDays: number;
  ruleSetId: string;
  ruleVersion: number;
  ruleStatus: RuleStatus;
  source: string;
  sourceDate: string;
}

export interface ObligationWithStatus extends TaxObligation {
  paidAmount: Money;
  remainingAmount: Money;
  status: ObligationStatus;
  penalty: PenaltyEstimate | null;
}

export interface ReminderDispatchRecord {
  id: string;
  dedupeKey: string;
  userId: string;
  merchantId: string;
  obligationId: string;
  tier: ReminderTier;
  channel: ReminderChannel;
  status: "sent" | "failed" | "pending";
  messageFr: string;
  messageEn: string;
  provider: string;
  externalId?: string;
  error?: string;
  sentAt: string;
  createdAt: string;
}

export interface BroadcastTarget {
  scope: "all" | "regime" | "city" | "status";
  regime?: Regime;
  city?: string;
  status?: UserStatus;
}

export interface BroadcastMessage {
  id: string;
  title: string;
  body: string;
  channels: ("in_app" | "sms" | "push" | "email")[];
  target: BroadcastTarget;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  createdBy: string;
  createdAt: string;
}

export interface UserNotification {
  id: string;
  userId: string;
  kind: "reminder" | "broadcast" | "system";
  titleFr: string;
  titleEn: string;
  bodyFr: string;
  bodyEn: string;
  channel: "in_app" | ReminderChannel;
  readAt?: string;
  relatedObligationId?: string;
  broadcastId?: string;
  createdAt: string;
}

export interface TaxSheet {
  slug: string;
  titleFr: string;
  titleEn: string;
  summaryFr: string;
  summaryEn: string;
  whoFr: string;
  whoEn: string;
  whenFr: string;
  whenEn: string;
  howMuchFr: string;
  howMuchEn: string;
  howToPayFr: string;
  howToPayEn: string;
  penaltiesNoteFr: string;
  penaltiesNoteEn: string;
  relatedGuideSlugs: string[];
  showSimulatorLink: boolean;
  sources: string[];
  validatedDate: string;
}

export type PaymentMethod = "cash" | "bank" | "mobile_money";
export type DocumentType = "attestation" | "patente" | "declaration" | "quittance" | "other";

export interface Obligation {
  id: string;
  taxType: string;
  taxTypeLabelFr: string;
  taxTypeLabelEn: string;
  period: string;
  dueDate: string;
  amountDue: Money;
  status: ObligationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  obligationId: string;
  amount: Money;
  date: string;
  method: PaymentMethod;
  reference?: string;
  proofKey?: string;
  proofName?: string;
  status: "recorded" | "cancelled";
  clientId: string;
  createdAt: string;
  updatedAt: string;
  cancelledAt?: string;
  cancelledBy?: string;
}

export interface Document {
  id: string;
  type: DocumentType;
  name: string;
  fileKey: string;
  fileName: string;
  expiresAt?: string;
  issuedAt?: string;
  createdAt: string;
  updatedAt: string;
}
