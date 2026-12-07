/**
 * Types du domaine fiscal partagés entre le serveur, l'interface et les tests.
 * Lot TSEFACK Klein — BF-27 à BF-34, BF-38 à BF-41, BF-44.
 *
 * Les montants sont exprimés en francs CFA (XAF) entiers : le XAF n'a pas de
 * sous-unité, on n'utilise donc jamais de flottants pour persister de l'argent.
 */

export type Locale = "fr" | "en";

export type Money = number;

export type Regime = "IGS" | "REEL_SIMPLIFIE" | "REEL";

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
  igsBrackets: TaxBracket[];
  /** Taux du réel simplifié appliqué au chiffre d'affaires. */
  reelSimplifieRate: number;
  /** Cotisation minimale du réel simplifié, en XAF. */
  reelSimplifieMinimum: number;
  /** Taux de TVA (0.1925 = 19,25 %). */
  tvaRate: number;
  penalties: PenaltyParams;
  /** Échéances par régime (jour/mois), modifiables sans toucher au code. */
  deadlines: {
    igsAnnual: { day: number; month: number };
    simplifiedQuarterly: { day: number; month: number };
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
  estimable: boolean;
  /** Explication lisible des paramètres appliqués. */
  methodFr: string;
  methodEn: string;
  bracket: TaxBracket | null;
  rate: number | null;
  minimumApplied: boolean;
  ruleSetId: string;
  ruleVersion: number;
  ruleYear: number;
  ruleStatus: RuleStatus;
  source: string;
  sourceDate: string;
}

export interface RegimeComparison {
  turnover: Money;
  estimates: TaxEstimate[];
  cheapest: Regime | null;
  difference: Money | null;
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
/* Paiements, documents et tableau de bord (lot Arielle)               */
/* ------------------------------------------------------------------ */

export type PaymentMethod = "cash" | "bank" | "mobile_money";
export type ObligationStatus = "upcoming" | "due" | "paid" | "partially_paid" | "late" | "cancelled";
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
