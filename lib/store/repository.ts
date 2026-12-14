import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import type {
  AccountUser,
  AuditLog,
  BroadcastMessage,
  Establishment,
  ExpenseOperation,
  Invoice,
  Document,
  Obligation,
  Payment,
  MerchantMembership,
  MerchantProfile,
  ObligationWithStatus,
  OtpChallenge,
  ProfileChangeRecord,
  ReminderDispatchRecord,
  ReminderPreferences,
  Regime,
  SaleOperation,
  TaxObligation,
  TaxObligationType,
  TaxRuleSet,
  UserNotification,
  UserSession,
  UserStatus,
} from "@/lib/domain/types";
import { buildInvoice, getCategory, nextInvoiceNumber } from "@/lib/domain/operations";
import { pickRuleSetForYear } from "@/lib/domain/tax";
import { computeSupervisionMetrics, type SupervisionMetrics, type SupervisionPayment } from "@/lib/domain/supervision";
import { computeProfileDiff } from "@/lib/domain/accounts";
import {
  generateAnnualObligations,
  recomputeObligationStatus,
} from "@/lib/domain/obligations";
import { computeDueReminderCandidates, resolveBroadcastRecipients } from "@/lib/domain/reminders";
import {
  generateOtpCode,
  generateSalt,
  generateSessionToken,
  hashOtp,
  hashSessionToken,
  verifyOtpHash,
} from "@/lib/auth/crypto";
import { dispatchNotification, isSmsSandboxMode } from "@/lib/notifications/providers";
import { createInitialDatabase, type FiscalDatabase } from "@/lib/data/demo";
import type {
  BroadcastInput,
  EstablishmentInput,
  ExpenseInput,
  InvoiceInput,
  DocumentInput,
  PaymentInput,
  PaymentUpdateInput,
  ManualObligationInput,
  MembershipInviteInput,
  MerchantProfileInput,
  OtpLoginVerifyInput,
  OtpRegisterVerifyInput,
  ReminderPreferencesInput,
  RuleSetInput,
  SaleInput,
} from "@/lib/validation";

/**
 * Persistance du domaine (socle TSEFACK Klein + lot FOKAM Wilfried).
 *
 * Deux modes sont supportés :
 * - Vercel Blob lorsque `BLOB_STORE_ID` ou `BLOB_READ_WRITE_TOKEN` est fourni :
 *   indispensable sur Vercel, dont le système de fichiers est en lecture seule
 *   et éphémère ;
 * - fichier JSON local `.data/fiscam.json` pour le développement et les tests.
 *
 * Le document complet reste conforme au contrat de données cible décrit dans
 * `prisma/schema.prisma`. Le passage à un adaptateur PostgreSQL/Prisma pourra
 * remplacer ce stockage sans modifier les fonctions métier.
 */

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "fiscam.json");
const BLOB_PATHNAME = "fiscam/db.json";
const BLOB_MAX_ATTEMPTS = 8;

let queue: Promise<unknown> = Promise.resolve();

type BlobOptions = {
  access: "private";
  storeId?: string;
  token?: string;
};

/** Retourne la configuration Vercel Blob si le déploiement en fournit une. */
function blobConfig(): BlobOptions | null {
  const storeId = process.env.BLOB_STORE_ID?.trim();
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (!storeId && !token) return null;
  return { access: "private", storeId, token };
}

/**
 * Lit le document persistant. `useCache: false` court-circuite le CDN pour que
 * les écritures d'une requête soient visibles par la suivante.
 */
async function blobRead(config: BlobOptions): Promise<{ raw: string; etag: string | null }> {
  const result = await get(BLOB_PATHNAME, { ...config, useCache: false });
  if (!result) return { raw: "", etag: null };
  // `get` renvoie un ETag faible (`W/"…"`) alors que l'API `put` compare
  // l'ETag fort : on retire le préfixe de faiblesse.
  const etag = result.blob.etag.replace(/^W\//, "");
  return { raw: await new Response(result.stream).text(), etag };
}

/** Crée le document initial ; un échec de course signifie qu'il existe déjà. */
async function blobInitialize(config: BlobOptions): Promise<void> {
  try {
    await put(BLOB_PATHNAME, JSON.stringify(createInitialDatabase()), {
      ...config,
      addRandomSuffix: false,
      allowOverwrite: false,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
  } catch {
    // Une autre instance a créé le document entre-temps.
  }
}

/** Complète une base ancienne avec les collections ajoutées par les lots suivants. */
function normalizeDatabase(raw: string): FiscalDatabase {
  const parsed = JSON.parse(raw) as Partial<FiscalDatabase>;
  const fallback = createInitialDatabase();
  parsed.ruleSets ??= fallback.ruleSets;
  parsed.sales ??= fallback.sales;
  parsed.expenses ??= fallback.expenses;
  parsed.invoices ??= fallback.invoices;
  parsed.users ??= fallback.users;
  parsed.reminders ??= fallback.reminders;
  parsed.payments ??= fallback.payments;
  parsed.auditLogs ??= fallback.auditLogs;
  parsed.accounts ??= fallback.accounts;
  parsed.otpChallenges ??= [];
  parsed.sessions ??= [];
  parsed.merchants ??= fallback.merchants;
  parsed.establishments ??= fallback.establishments;
  parsed.memberships ??= fallback.memberships;
  parsed.profileHistory ??= fallback.profileHistory;
  parsed.obligations ??= fallback.obligations;
  parsed.reminderLogs ??= fallback.reminderLogs;
  parsed.broadcasts ??= fallback.broadcasts;
  parsed.notifications ??= fallback.notifications;
  parsed.arielleObligations ??= fallback.arielleObligations;
  parsed.ariellePayments ??= fallback.ariellePayments;
  parsed.documents ??= fallback.documents;
  migrateDatabase(parsed as FiscalDatabase);
  return parsed as FiscalDatabase;
}

async function ensureFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify(createInitialDatabase(), null, 2), "utf8");
  }
}

async function read(): Promise<FiscalDatabase> {
  const config = blobConfig();
  if (config) {
    let current = await blobRead(config);
    if (!current.etag) {
      await blobInitialize(config);
      current = await blobRead(config);
    }
    if (!current.raw) throw new Error("Initialisation du stockage impossible.");
    return normalizeDatabase(current.raw);
  }

  await ensureFile();
  return normalizeDatabase(await fs.readFile(DATA_FILE, "utf8"));
}

/**
 * Migration defensive des données persistées avant la réforme de la fiscalité
 * locale (loi n° 2024/020) : le régime `REEL_SIMPLIFIE` n'existe plus et les
 * jeux de règles doivent porter les paramètres CAC / CGA / échéances.
 */
function migrateDatabase(db: FiscalDatabase): void {
  const normalizeRegime = (value: unknown) =>
    value === "REEL_SIMPLIFIE" ? "IGS" : (value as Regime);

  for (const account of db.accounts ?? []) account.regime = normalizeRegime(account.regime);
  for (const merchant of db.merchants ?? []) merchant.regime = normalizeRegime(merchant.regime);
  for (const user of db.users ?? []) user.regime = normalizeRegime(user.regime);
  for (const obligation of db.obligations ?? []) {
    obligation.regime = normalizeRegime(obligation.regime);
    if (
      obligation.taxType === ("REEL_SIMPLIFIE_ACOMPTE" as TaxObligationType) ||
      obligation.taxType === ("REEL_SIMPLIFIE_SOLDE" as TaxObligationType)
    ) {
      obligation.taxType = "IGS";
    }
  }

  for (const rules of db.ruleSets ?? []) {
    const legacy = rules as TaxRuleSet & {
      reelSimplifieRate?: number;
      reelSimplifieMinimum?: number;
      deadlines?: Record<string, { day: number; month: number }>;
    };
    legacy.igsCacRate ??= 0.1;
    legacy.igsCgaReductionRate ??= 0.5;
    legacy.igsProfessionalTurnoverThreshold ??= 30_000_000;
    legacy.reelIsRate ??= 0.25;
    legacy.reelCacRate ??= 0.1;
    legacy.reelAdvanceRate ??= 0.022;
    const deadlines = (legacy.deadlines ?? {}) as Record<string, { day: number; month: number }>;
    deadlines.igsDeclaration ??= deadlines.igsAnnual ?? { day: 15, month: 4 };
    deadlines.igsQuarterly ??= deadlines.simplifiedQuarterly ?? { day: 15, month: 4 };
    deadlines.dsfAnnual ??= { day: 15, month: 3 };
    delete deadlines.igsAnnual;
    delete deadlines.simplifiedQuarterly;
    legacy.deadlines = deadlines as TaxRuleSet["deadlines"];
    delete legacy.reelSimplifieRate;
    delete legacy.reelSimplifieMinimum;
  }
}

export async function readDb(): Promise<FiscalDatabase> {
  return read();
}

/** Sérialise les écritures locales et protège les écritures distantes. */
export async function mutate<T>(mutator: (db: FiscalDatabase) => T | Promise<T>): Promise<T> {
  const config = blobConfig();
  if (config) return mutateBlob(config, mutator);

  const run = queue.then(async () => {
    const db = await read();
    const result = await mutator(db);
    await fs.writeFile(DATA_FILE, JSON.stringify(db, null, 2), "utf8");
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

/**
 * Le document entier est réécrit à chaque mutation. Le `ifMatch` sur l'ETag
 * transforme l'écriture en compare-and-swap : si une autre instance a modifié
 * le document entre-temps, la tentative est rejouée sur la version à jour.
 */
async function mutateBlob<T>(
  config: BlobOptions,
  mutator: (db: FiscalDatabase) => T | Promise<T>,
): Promise<T> {
  for (let attempt = 0; attempt < BLOB_MAX_ATTEMPTS; attempt += 1) {
    const current = await blobRead(config);
    if (!current.etag) {
      await blobInitialize(config);
      continue;
    }

    const db = normalizeDatabase(current.raw);
    const result = await mutator(db);

    try {
      await put(BLOB_PATHNAME, JSON.stringify(db), {
        ...config,
        addRandomSuffix: false,
        allowOverwrite: true,
        ifMatch: current.etag,
        contentType: "application/json",
        cacheControlMaxAge: 60,
      });
      return result;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) continue;
      throw error;
    }
  }

  throw new Error("Le service est momentanément occupé. Veuillez réessayer.");
}

function audit(
  db: FiscalDatabase,
  actor: string,
  action: string,
  entity: string,
  entityId: string,
  detail: string,
): AuditLog {
  const log: AuditLog = {
    id: randomUUID(),
    actor,
    action,
    entity,
    entityId,
    detail,
    createdAt: new Date().toISOString(),
  };
  db.auditLogs.unshift(log);
  return log;
}

/** Synchronise le référentiel de lecture supervision (BF-44) depuis `accounts`. */
function syncSupervisionUsers(db: FiscalDatabase): void {
  db.users = db.accounts.map((acc) => ({
    id: acc.id,
    phone: acc.phone,
    city: acc.city,
    regime: acc.regime,
    status: acc.status,
    createdAt: acc.createdAt,
  }));
}

/* ------------------------------------------------------------------ */
/* Règles fiscales (BF-41)                                             */
/* ------------------------------------------------------------------ */

export async function listRuleSets(): Promise<TaxRuleSet[]> {
  const db = await read();
  return [...db.ruleSets].sort(
    (a, b) => (b.year - a.year) || (b.version - a.version),
  );
}

export async function getRuleSet(id: string): Promise<TaxRuleSet | null> {
  const db = await read();
  return db.ruleSets.find((rules) => rules.id === id) ?? null;
}

/** Jeu actif pour une année : version publiée la plus récente, sinon dernière version. */
export async function getActiveRuleSet(year: number): Promise<TaxRuleSet | null> {
  const db = await read();
  return pickRuleSetForYear(db.ruleSets, year);
}

export async function listAvailableYears(): Promise<number[]> {
  const db = await read();
  return [...new Set(db.ruleSets.map((rules) => rules.year))].sort((a, b) => b - a);
}

export async function createRuleSetVersion(
  input: RuleSetInput,
  actor: string,
): Promise<TaxRuleSet> {
  return mutate((db) => {
    const sameYear = db.ruleSets.filter((rules) => rules.year === input.year);
    const version = sameYear.reduce((max, rules) => Math.max(max, rules.version), 0) + 1;
    const now = new Date().toISOString();
    const rules: TaxRuleSet = {
      ...input,
      id: `rules-${input.year}-v${version}-${randomUUID().slice(0, 6)}`,
      version,
      status: "draft",
      createdBy: actor,
      createdAt: now,
      updatedAt: now,
    };
    db.ruleSets.push(rules);
    audit(
      db,
      actor,
      "rules.create",
      "TaxRuleSet",
      rules.id,
      `Création du jeu ${rules.year} v${rules.version} (brouillon).`,
    );
    return rules;
  });
}

export async function updateRuleSet(
  id: string,
  input: RuleSetInput,
  actor: string,
): Promise<TaxRuleSet> {
  return mutate((db) => {
    const rules = db.ruleSets.find((item) => item.id === id);
    if (!rules) throw new Error("Jeu de règles introuvable.");
    if (rules.status !== "draft") {
      throw new Error(
        "Seule une version brouillon est modifiable. Créez une nouvelle version pour publier un changement.",
      );
    }
    const before = JSON.stringify(rules.igsBrackets);
    Object.assign(rules, input, { updatedAt: new Date().toISOString() });
    audit(
      db,
      actor,
      "rules.update",
      "TaxRuleSet",
      rules.id,
      `Mise à jour du brouillon ${rules.year} v${rules.version}. Barème ${before === JSON.stringify(rules.igsBrackets) ? "inchangé" : "modifié"}.`,
    );
    return rules;
  });
}

export async function publishRuleSet(id: string, actor: string): Promise<TaxRuleSet> {
  return mutate((db) => {
    const rules = db.ruleSets.find((item) => item.id === id);
    if (!rules) throw new Error("Jeu de règles introuvable.");
    if (rules.status === "published") return rules;
    if (rules.igsBrackets.length === 0) throw new Error("Un barème vide ne peut pas être publié.");
    // Une seule version publiée par année : les précédentes passent en archive.
    for (const other of db.ruleSets) {
      if (other.year === rules.year && other.id !== rules.id && other.status === "published") {
        other.status = "archived";
        other.updatedAt = new Date().toISOString();
      }
    }
    rules.status = "published";
    rules.updatedAt = new Date().toISOString();
    audit(
      db,
      actor,
      "rules.publish",
      "TaxRuleSet",
      rules.id,
      `Publication du jeu ${rules.year} v${rules.version}. Validation déclarée par ${actor}.`,
    );
    return rules;
  });
}

export async function archiveRuleSet(id: string, actor: string): Promise<TaxRuleSet> {
  return mutate((db) => {
    const rules = db.ruleSets.find((item) => item.id === id);
    if (!rules) throw new Error("Jeu de règles introuvable.");
    rules.status = "archived";
    rules.updatedAt = new Date().toISOString();
    audit(db, actor, "rules.archive", "TaxRuleSet", rules.id, `Archivage du jeu ${rules.year} v${rules.version}.`);
    return rules;
  });
}

export async function listAuditLogs(limit = 50): Promise<AuditLog[]> {
  const db = await read();
  return db.auditLogs.slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Ventes, dépenses, factures (BF-31 à BF-33)                          */
/* ------------------------------------------------------------------ */

export async function listOperations(): Promise<{
  sales: SaleOperation[];
  expenses: ExpenseOperation[];
}> {
  const db = await read();
  const byDateDesc = <T extends { date: string }>(a: T, b: T) => (a.date < b.date ? 1 : -1);
  return {
    sales: [...db.sales].sort(byDateDesc),
    expenses: [...db.expenses].sort(byDateDesc),
  };
}

function assertCategory(categoryId: string, kind: "sale" | "expense"): void {
  const category = getCategory(categoryId);
  if (!category || category.kind !== kind) {
    throw new Error(`Catégorie « ${categoryId} » invalide pour une ${kind === "sale" ? "vente" : "dépense"}.`);
  }
}

export async function addSale(input: SaleInput & { clientId?: string }): Promise<SaleOperation> {
  return mutate((db) => {
    assertCategory(input.categoryId, "sale");
    const sale: SaleOperation = {
      id: randomUUID(),
      clientId: input.clientId ?? randomUUID(),
      date: input.date,
      label: input.label,
      categoryId: input.categoryId,
      amount: input.amount,
      createdAt: new Date().toISOString(),
      syncedFromOffline: false,
    };
    db.sales.push(sale);
    return sale;
  });
}

export async function addExpense(input: ExpenseInput & { clientId?: string }): Promise<ExpenseOperation> {
  return mutate((db) => {
    assertCategory(input.categoryId, "expense");
    const expense: ExpenseOperation = {
      id: randomUUID(),
      clientId: input.clientId ?? randomUUID(),
      date: input.date,
      label: input.label,
      categoryId: input.categoryId,
      amount: input.amount,
      createdAt: new Date().toISOString(),
      syncedFromOffline: false,
      sourceInvoiceId: input.sourceInvoiceId,
    };
    db.expenses.push(expense);
    return expense;
  });
}

export interface SyncResult {
  acceptedSales: number;
  acceptedExpenses: number;
  duplicates: number;
}

/**
 * Synchronisation d'un lot de saisies hors ligne (BF-31).
 * Déduplication par `clientId` : rejouer un lot ne crée pas de doublons.
 */
export async function syncOfflineBatch(batch: {
  sales: (SaleInput & { clientId: string })[];
  expenses: (ExpenseInput & { clientId: string })[];
}): Promise<SyncResult> {
  return mutate((db) => {
    const knownIds = new Set([
      ...db.sales.map((sale) => sale.clientId),
      ...db.expenses.map((expense) => expense.clientId),
    ]);
    let duplicates = 0;
    let acceptedSales = 0;
    let acceptedExpenses = 0;
    const now = new Date().toISOString();

    for (const sale of batch.sales) {
      if (knownIds.has(sale.clientId)) {
        duplicates += 1;
        continue;
      }
      assertCategory(sale.categoryId, "sale");
      knownIds.add(sale.clientId);
      db.sales.push({
        id: randomUUID(),
        clientId: sale.clientId,
        date: sale.date,
        label: sale.label,
        categoryId: sale.categoryId,
        amount: sale.amount,
        createdAt: now,
        syncedFromOffline: true,
      });
      acceptedSales += 1;
    }

    for (const expense of batch.expenses) {
      if (knownIds.has(expense.clientId)) {
        duplicates += 1;
        continue;
      }
      assertCategory(expense.categoryId, "expense");
      knownIds.add(expense.clientId);
      db.expenses.push({
        id: randomUUID(),
        clientId: expense.clientId,
        date: expense.date,
        label: expense.label,
        categoryId: expense.categoryId,
        amount: expense.amount,
        createdAt: now,
        syncedFromOffline: true,
        sourceInvoiceId: expense.sourceInvoiceId,
      });
      acceptedExpenses += 1;
    }

    return { acceptedSales, acceptedExpenses, duplicates };
  });
}

export async function listInvoices(): Promise<Invoice[]> {
  const db = await read();
  return [...db.invoices].sort((a, b) => (a.date < b.date ? 1 : -1));
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  const db = await read();
  return db.invoices.find((invoice) => invoice.id === id) ?? null;
}

export async function createInvoice(input: InvoiceInput): Promise<Invoice> {
  return mutate((db) => {
    const year = Number(input.date.slice(0, 4));
    const rules = pickRuleSetForYear(db.ruleSets, year);
    const tvaRate = rules?.tvaRate ?? 0.1925;
    const invoice = buildInvoice({
      id: randomUUID(),
      number: nextInvoiceNumber(db.invoices, year),
      clientName: input.clientName,
      clientPhone: input.clientPhone,
      date: input.date,
      exempt: input.exempt,
      tvaRate,
      createdAt: new Date().toISOString(),
      lines: input.lines.map((line) => ({ ...line, id: randomUUID() })),
    });
    db.invoices.push(invoice);
    return invoice;
  });
}

/* ------------------------------------------------------------------ */
/* Supervision (BF-44)                                                 */
/* ------------------------------------------------------------------ */

export async function getSupervisionMetrics(): Promise<SupervisionMetrics> {
  const db = await read();
  return computeSupervisionMetrics({
    users: db.users,
    reminders: db.reminders,
    payments: db.payments,
    operations: [
      ...db.sales.map((sale) => ({ createdAt: sale.createdAt })),
      ...db.expenses.map((expense) => ({ createdAt: expense.createdAt })),
    ],
    invoices: db.invoices.map((invoice) => ({ totalTTC: invoice.totalTTC, date: invoice.date })),
  });
}

/* ------------------------------------------------------------------ */
/* Authentification OTP & Sessions (BF-01, BF-04, BF-06)               */
/* ------------------------------------------------------------------ */

export async function requestOtpChallenge(
  phone: string,
  mode: "login" | "register" = "login",
  now = new Date(),
): Promise<{
  challengeId: string;
  expiresAt: string;
  sandboxCode?: string;
}> {
  const code = generateOtpCode();
  const salt = generateSalt();
  const codeHash = hashOtp(code, salt);
  const expiresAt = new Date(now.getTime() + 5 * 60 * 1000).toISOString();

  const result = await mutate((db) => {
    const existingAccount = db.accounts.find((acc) => acc.phone === phone);
    if (mode === "login") {
      if (!existingAccount) {
        throw new Error(
          "Aucun compte trouvé pour ce numéro. Créez un compte pour commencer.",
        );
      }
      if (existingAccount.status === "suspended") {
        throw new Error(
          "Ce compte est suspendu. Contactez un administrateur FiscCam.",
        );
      }
      if (!hasActiveMerchantAccess(db, existingAccount)) {
        throw new Error(
          "Votre accès à cet espace a été révoqué. Contactez le propriétaire ou un administrateur.",
        );
      }
    } else if (existingAccount) {
      throw new Error(
        "Un compte existe déjà pour ce numéro. Connectez-vous plutôt.",
      );
    }

    // Invalider les anciens challenges non consommés pour ce numéro.
    for (const ch of db.otpChallenges) {
      if (ch.phone === phone && !ch.consumedAt) {
        ch.consumedAt = now.toISOString();
      }
    }
    const challenge: OtpChallenge = {
      id: `otp-${randomUUID()}`,
      phone,
      codeHash,
      salt,
      expiresAt,
      attempts: 0,
      maxAttempts: 5,
      createdAt: now.toISOString(),
    };
    db.otpChallenges.unshift(challenge);
    return { challengeId: challenge.id };
  });

  await dispatchNotification({
    to: phone,
    channel: "sms",
    title: "FiscCam OTP",
    body: `Votre code FiscCam (${mode === "register" ? "inscription" : "connexion"}) est ${code} (valable 5 minutes).`,
  });

  return {
    challengeId: result.challengeId,
    expiresAt,
    sandboxCode: isSmsSandboxMode() ? code : undefined,
  };
}

function consumeOtpChallenge(
  db: FiscalDatabase,
  phone: string,
  code: string,
  now: Date,
  nowIso: string,
): { ok: true } | { ok: false; errorMessage: string } {
  const challenge = db.otpChallenges.find((ch) => ch.phone === phone && !ch.consumedAt);
  if (!challenge) {
    return {
      ok: false,
      errorMessage: "Aucun code OTP actif pour ce numéro. Demandez un nouveau code.",
    };
  }
  if (challenge.attempts >= challenge.maxAttempts) {
    return {
      ok: false,
      errorMessage: "Nombre maximal de tentatives dépassé. Demandez un nouveau code.",
    };
  }
  if (now.getTime() > new Date(challenge.expiresAt).getTime()) {
    challenge.consumedAt = nowIso;
    return {
      ok: false,
      errorMessage: "Code OTP expiré. Demandez un nouveau code.",
    };
  }
  challenge.attempts += 1;
  if (!verifyOtpHash(code, challenge.salt, challenge.codeHash)) {
    return { ok: false, errorMessage: "Code OTP incorrect." };
  }
  challenge.consumedAt = nowIso;
  return { ok: true };
}

function hasActiveMerchantAccess(db: FiscalDatabase, user: AccountUser): boolean {
  if (user.role === "ADMIN") return true;
  if (db.merchants.some((m) => m.ownerUserId === user.id)) return true;
  return db.memberships.some((m) => m.userId === user.id && m.status === "active");
}

function resolveActiveMerchantIdForUser(
  db: FiscalDatabase,
  user: AccountUser,
  preferredMerchantId?: string,
): string | undefined {
  if (user.role === "ADMIN") {
    return preferredMerchantId ?? user.merchantId;
  }
  const activeMemberships = db.memberships.filter(
    (m) => m.userId === user.id && m.status === "active",
  );
  if (preferredMerchantId) {
    const ownsPreferred = db.merchants.some(
      (m) => m.id === preferredMerchantId && m.ownerUserId === user.id,
    );
    const hasPreferredMembership = activeMemberships.some(
      (m) => m.merchantId === preferredMerchantId,
    );
    if (ownsPreferred || hasPreferredMembership) {
      return preferredMerchantId;
    }
  }
  const owned = db.merchants.find((m) => m.ownerUserId === user.id);
  if (owned) return owned.id;
  return activeMemberships[0]?.merchantId;
}

function issueUserSession(
  db: FiscalDatabase,
  user: AccountUser,
  tokenHash: string,
  now: Date,
  nowIso: string,
): UserSession {
  const activeMerchantId = resolveActiveMerchantIdForUser(db, user, user.merchantId);
  const primaryEst =
    db.establishments.find(
      (est) => est.merchantId === activeMerchantId && est.isPrimary,
    ) ?? db.establishments.find((est) => est.merchantId === activeMerchantId);

  const session: UserSession = {
    id: `sess-${randomUUID()}`,
    userId: user.id,
    tokenHash,
    activeMerchantId,
    activeEstablishmentId: primaryEst?.id,
    createdAt: nowIso,
    expiresAt: new Date(now.getTime() + 7 * 24 * 3600 * 1000).toISOString(),
  };
  db.sessions.unshift(session);
  return session;
}

export async function verifyLoginOtpAndCreateSession(
  input: OtpLoginVerifyInput,
  now = new Date(),
): Promise<{
  rawToken: string;
  session: UserSession;
  user: AccountUser;
}> {
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const nowIso = now.toISOString();

  const outcome = await mutate(
    (
      db,
    ):
      | { ok: true; data: { rawToken: string; session: UserSession; user: AccountUser } }
      | { ok: false; errorMessage: string } => {
      const check = consumeOtpChallenge(db, input.phone, input.code, now, nowIso);
      if (!check.ok) return check;

      const user = db.accounts.find((acc) => acc.phone === input.phone);
      if (!user) {
        return {
          ok: false,
          errorMessage: "Aucun compte trouvé pour ce numéro. Créez un compte pour commencer.",
        };
      }
      if (user.status === "suspended") {
        return {
          ok: false,
          errorMessage: "Ce compte est suspendu. Contactez un administrateur.",
        };
      }
      if (!hasActiveMerchantAccess(db, user)) {
        return {
          ok: false,
          errorMessage:
            "Votre accès à cet espace a été révoqué. Contactez le propriétaire ou un administrateur.",
        };
      }
      audit(db, user.phone, "auth.login", "User", user.id, `Connexion OTP de ${user.phone}.`);
      const session = issueUserSession(db, user, tokenHash, now, nowIso);
      return { ok: true, data: { rawToken, session, user } };
    },
  );

  if (!outcome.ok) {
    throw new Error(outcome.errorMessage);
  }
  return outcome.data;
}

export async function verifyRegisterOtpAndCreateSession(
  input: OtpRegisterVerifyInput,
  now = new Date(),
): Promise<{
  rawToken: string;
  session: UserSession;
  user: AccountUser;
  merchant: MerchantProfile;
}> {
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const nowIso = now.toISOString();

  const outcome = await mutate(
    (
      db,
    ):
      | {
          ok: true;
          data: {
            rawToken: string;
            session: UserSession;
            user: AccountUser;
            merchant: MerchantProfile;
          };
        }
      | { ok: false; errorMessage: string } => {
      const check = consumeOtpChallenge(db, input.phone, input.code, now, nowIso);
      if (!check.ok) return check;

      if (db.accounts.some((acc) => acc.phone === input.phone)) {
        return {
          ok: false,
          errorMessage: "Un compte existe déjà pour ce numéro. Connectez-vous plutôt.",
        };
      }
      if (
        db.merchants.some(
          (m) => m.niu.toUpperCase() === input.niu.toUpperCase(),
        )
      ) {
        return {
          ok: false,
          errorMessage: `Le NIU ${input.niu} est déjà attribué à un autre commerçant.`,
        };
      }

      const userId = `u-${randomUUID().slice(0, 8)}`;
      const merchantId = `m-${randomUUID().slice(0, 8)}`;

      const user: AccountUser = {
        id: userId,
        phone: input.phone,
        fullName: input.fullName,
        role: "OWNER",
        locale: "fr",
        status: "active",
        city: input.city,
        regime: input.regime,
        merchantId,
        reminderPreferences: { sms: true, push: true, whatsapp: false, email: false },
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const merchant: MerchantProfile = {
        id: merchantId,
        ownerUserId: userId,
        name: input.businessName,
        niu: input.niu,
        activity: input.activity,
        city: input.city,
        taxOffice: input.taxOffice,
        regime: input.regime,
        estimatedAnnualTurnover: input.estimatedAnnualTurnover,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const establishment: Establishment = {
        id: `est-${randomUUID().slice(0, 8)}`,
        merchantId,
        name: `${input.businessName} (Siège)`,
        code: "PR-01",
        activity: input.activity,
        city: input.city,
        taxOffice: input.taxOffice,
        isPrimary: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      db.accounts.push(user);
      db.merchants.push(merchant);
      db.establishments.push(establishment);
      db.memberships.push({
        id: `mem-${randomUUID().slice(0, 8)}`,
        merchantId,
        userId,
        role: "OWNER",
        invitedBy: "self",
        status: "active",
        createdAt: nowIso,
      });

      const year = now.getUTCFullYear();
      const ruleSet = pickRuleSetForYear(db.ruleSets, year) ?? db.ruleSets[0];
      if (ruleSet) {
        const generated = generateAnnualObligations({
          merchant,
          establishment,
          year,
          ruleSet,
          now: nowIso,
        });
        for (const item of generated) {
          db.obligations.push({
            ...item,
            id: `obl-${randomUUID().slice(0, 8)}`,
          });
        }
      }

      syncSupervisionUsers(db);
      audit(
        db,
        user.phone,
        "auth.register",
        "User",
        user.id,
        `Inscription de ${user.fullName} (${merchant.name}, NIU ${merchant.niu}, ${merchant.regime}).`,
      );

      const session = issueUserSession(db, user, tokenHash, now, nowIso);
      return { ok: true, data: { rawToken, session, user, merchant } };
    },
  );

  if (!outcome.ok) {
    throw new Error(outcome.errorMessage);
  }
  return outcome.data;
}

export async function loginDemoAccount(
  userId: string,
  now = new Date(),
): Promise<{ rawToken: string; session: UserSession; user: AccountUser }> {
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const nowIso = now.toISOString();

  return mutate((db) => {
    const user = db.accounts.find((acc) => acc.id === userId);
    if (!user) throw new Error("Compte introuvable.");
    if (user.status === "suspended") {
      throw new Error("Ce compte est suspendu.");
    }
    if (!hasActiveMerchantAccess(db, user)) {
      throw new Error(
        "Votre accès à cet espace a été révoqué. Contactez le propriétaire ou un administrateur.",
      );
    }
    const session = issueUserSession(db, user, tokenHash, now, nowIso);
    audit(db, user.phone, "auth.demo_login", "User", user.id, `Connexion démo (${user.role}).`);
    return { rawToken, session, user };
  });
}

export interface SessionContext {
  session: UserSession;
  user: AccountUser;
  merchant: MerchantProfile | null;
  membership: MerchantMembership | null;
  establishments: Establishment[];
  effectiveRole: AccountUser["role"];
}

export async function getSessionContextByTokenHash(
  tokenHash: string,
  now = new Date(),
): Promise<SessionContext | null> {
  const db = await read();
  const session = db.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session || session.revokedAt) return null;
  if (now.getTime() > new Date(session.expiresAt).getTime()) return null;

  const user = db.accounts.find((acc) => acc.id === session.userId);
  if (!user || user.status === "suspended") return null;
  if (!hasActiveMerchantAccess(db, user)) return null;

  const merchantId = resolveActiveMerchantIdForUser(db, user, session.activeMerchantId);
  const membership =
    db.memberships.find(
      (m) =>
        m.userId === user.id &&
        m.status === "active" &&
        (!merchantId || m.merchantId === merchantId),
    ) ?? null;

  const merchant = merchantId
    ? db.merchants.find((m) => m.id === merchantId) ?? null
    : null;
  const establishments = merchant
    ? db.establishments.filter((est) => est.merchantId === merchant.id)
    : [];

  const effectiveRole =
    user.role === "ADMIN" ? "ADMIN" : membership?.role ?? user.role;

  return {
    session,
    user,
    merchant,
    membership,
    establishments,
    effectiveRole,
  };
}

export async function revokeSession(tokenHash: string): Promise<void> {
  await mutate((db) => {
    const session = db.sessions.find((s) => s.tokenHash === tokenHash);
    if (session && !session.revokedAt) {
      session.revokedAt = new Date().toISOString();
      const user = db.accounts.find((u) => u.id === session.userId);
      audit(
        db,
        user?.phone ?? session.userId,
        "auth.logout",
        "UserSession",
        session.id,
        "Déconnexion sécurisée et révocation de session.",
      );
    }
  });
}

export async function switchSessionEstablishment(
  tokenHash: string,
  establishmentId: string,
): Promise<void> {
  await mutate((db) => {
    const session = db.sessions.find((s) => s.tokenHash === tokenHash && !s.revokedAt);
    if (!session) throw new Error("Session expirée ou révoquée.");
    const est = db.establishments.find(
      (item) => item.id === establishmentId && item.merchantId === session.activeMerchantId,
    );
    if (!est) throw new Error("Établissement introuvable.");
    session.activeEstablishmentId = est.id;
  });
}

/* ------------------------------------------------------------------ */
/* Profil commerçant, établissements, équipe, préférences (BF-02..14)  */
/* ------------------------------------------------------------------ */

export interface MerchantBundle {
  merchant: MerchantProfile;
  owner: AccountUser;
  establishments: Establishment[];
  memberships: (MerchantMembership & { user: AccountUser })[];
  history: ProfileChangeRecord[];
}

export async function getMerchantBundle(merchantId = "m1"): Promise<MerchantBundle | null> {
  const db = await read();
  const merchant =
    db.merchants.find((m) => m.id === merchantId) ?? db.merchants[0] ?? null;
  if (!merchant) return null;
  const owner =
    db.accounts.find((acc) => acc.id === merchant.ownerUserId) ?? db.accounts[0];
  const establishments = db.establishments.filter((est) => est.merchantId === merchant.id);
  const memberships = db.memberships
    .filter((m) => m.merchantId === merchant.id)
    .map((m) => {
      const user = db.accounts.find((acc) => acc.id === m.userId);
      return user ? { ...m, user } : null;
    })
    .filter((item): item is MerchantMembership & { user: AccountUser } => item !== null);
  const history = db.profileHistory
    .filter((h) => h.merchantId === merchant.id)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return { merchant, owner, establishments, memberships, history };
}

export async function updateMerchantProfile(
  merchantId: string,
  input: MerchantProfileInput,
  actor: string,
): Promise<{ merchant: MerchantProfile; changedCount: number }> {
  return mutate((db) => {
    const merchant = db.merchants.find((m) => m.id === merchantId);
    if (!merchant) throw new Error("Profil commerçant introuvable.");

    const duplicateNiu = db.merchants.find(
      (m) => m.id !== merchantId && m.niu.toUpperCase() === input.niu.toUpperCase(),
    );
    if (duplicateNiu) {
      throw new Error(`Le NIU ${input.niu} est déjà attribué à un autre commerçant.`);
    }

    const diff = computeProfileDiff(merchant, input);
    const changedKeys = Object.keys(diff);
    const nowIso = new Date().toISOString();

    Object.assign(merchant, input, {
      cgaMember: input.cgaMember ?? merchant.cgaMember ?? false,
      isProfessional: input.isProfessional ?? merchant.isProfessional ?? false,
      updatedAt: nowIso,
    });

    const owner = db.accounts.find((acc) => acc.id === merchant.ownerUserId);
    if (owner) {
      owner.city = input.city;
      owner.regime = input.regime;
      owner.updatedAt = nowIso;
      syncSupervisionUsers(db);
    }

    if (changedKeys.length > 0) {
      db.profileHistory.unshift({
        id: `ph-${randomUUID()}`,
        merchantId: merchant.id,
        actor,
        changedFields: diff,
        createdAt: nowIso,
      });
      audit(
        db,
        actor,
        "profile.update",
        "Merchant",
        merchant.id,
        `Modification du profil (${changedKeys.join(", ")}).`,
      );
    }

    return { merchant, changedCount: changedKeys.length };
  });
}

export async function createEstablishment(
  merchantId: string,
  input: EstablishmentInput,
  actor: string,
): Promise<Establishment> {
  return mutate((db) => {
    const merchant = db.merchants.find((m) => m.id === merchantId);
    if (!merchant) throw new Error("Commerçant introuvable.");
    const nowIso = new Date().toISOString();
    if (input.isPrimary) {
      for (const est of db.establishments) {
        if (est.merchantId === merchantId) est.isPrimary = false;
      }
    }
    const est: Establishment = {
      id: `est-${randomUUID().slice(0, 8)}`,
      merchantId,
      name: input.name,
      code: input.code || undefined,
      activity: input.activity,
      city: input.city,
      taxOffice: input.taxOffice,
      address: input.address || undefined,
      isPrimary: input.isPrimary,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.establishments.push(est);
    audit(
      db,
      actor,
      "establishment.create",
      "Establishment",
      est.id,
      `Ajout de l'établissement « ${est.name} » (${est.city}).`,
    );
    return est;
  });
}

export async function deleteEstablishment(
  merchantId: string,
  establishmentId: string,
  actor: string,
): Promise<void> {
  await mutate((db) => {
    const est = db.establishments.find(
      (item) => item.id === establishmentId && item.merchantId === merchantId,
    );
    if (!est) throw new Error("Établissement introuvable.");
    if (est.isPrimary) {
      throw new Error("Impossible de supprimer l'établissement principal.");
    }
    const hasObligations = db.obligations.some((o) => o.establishmentId === establishmentId);
    if (hasObligations) {
      throw new Error(
        "Cet établissement porte déjà des obligations fiscales : archivez-les ou conservez l'historique.",
      );
    }
    db.establishments = db.establishments.filter((item) => item.id !== establishmentId);
    audit(
      db,
      actor,
      "establishment.delete",
      "Establishment",
      establishmentId,
      `Suppression de l'établissement « ${est.name} ».`,
    );
  });
}

export async function inviteMerchantMember(
  merchantId: string,
  input: MembershipInviteInput,
  actor: string,
): Promise<MerchantMembership & { user: AccountUser }> {
  return mutate((db) => {
    const merchant = db.merchants.find((m) => m.id === merchantId);
    if (!merchant) throw new Error("Commerçant introuvable.");
    const nowIso = new Date().toISOString();

    let user = db.accounts.find((acc) => acc.phone === input.phone);
    if (!user) {
      user = {
        id: `u-${randomUUID().slice(0, 8)}`,
        phone: input.phone,
        fullName: input.fullName,
        role: input.role,
        locale: "fr",
        status: "active",
        city: merchant.city,
        regime: merchant.regime,
        merchantId,
        reminderPreferences: { sms: true, push: true, whatsapp: false, email: false },
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.accounts.push(user);
      syncSupervisionUsers(db);
    }

    const existing = db.memberships.find(
      (m) => m.merchantId === merchantId && m.userId === user!.id,
    );
    if (existing) {
      existing.role = input.role;
      existing.status = "active";
      user.merchantId ??= merchantId;
      user.role = input.role;
      user.updatedAt = nowIso;
      audit(
        db,
        actor,
        "team.update",
        "MerchantMembership",
        existing.id,
        `Mise à jour du rôle de ${user.phone} -> ${input.role}.`,
      );
      return { ...existing, user };
    }

    const membership: MerchantMembership = {
      id: `mem-${randomUUID().slice(0, 8)}`,
      merchantId,
      userId: user.id,
      role: input.role,
      invitedBy: actor,
      status: "active",
      createdAt: nowIso,
    };
    user.merchantId ??= merchantId;
    db.memberships.push(membership);
    audit(
      db,
      actor,
      "team.invite",
      "MerchantMembership",
      membership.id,
      `Ajout de ${user.fullName} (${user.phone}) en tant que ${input.role}.`,
    );
    return { ...membership, user };
  });
}

export async function revokeMerchantMember(
  merchantId: string,
  membershipId: string,
  actor: string,
): Promise<void> {
  await mutate((db) => {
    const membership = db.memberships.find(
      (m) => m.id === membershipId && m.merchantId === merchantId,
    );
    if (!membership) throw new Error("Membre introuvable.");
    const merchant = db.merchants.find((m) => m.id === merchantId);
    if (merchant && membership.userId === merchant.ownerUserId) {
      throw new Error("Impossible de révoquer le propriétaire principal.");
    }
    const nowIso = new Date().toISOString();
    membership.status = "revoked";
    const user = db.accounts.find((acc) => acc.id === membership.userId);
    if (user && user.merchantId === merchantId) {
      const nextActive = db.memberships.find(
        (m) => m.userId === user.id && m.status === "active",
      );
      user.merchantId = nextActive?.merchantId;
      user.updatedAt = nowIso;
    }
    for (const s of db.sessions) {
      if (s.userId === membership.userId && s.activeMerchantId === merchantId && !s.revokedAt) {
        s.revokedAt = nowIso;
      }
    }
    audit(
      db,
      actor,
      "team.revoke",
      "MerchantMembership",
      membershipId,
      `Révocation de l'accès pour l'utilisateur ${membership.userId}.`,
    );
  });
}

export async function updateReminderPreferences(
  userId: string,
  prefs: ReminderPreferencesInput,
  actor: string,
): Promise<ReminderPreferences> {
  return mutate((db) => {
    const user = db.accounts.find((acc) => acc.id === userId);
    if (!user) throw new Error("Utilisateur introuvable.");
    user.reminderPreferences = {
      ...user.reminderPreferences,
      sms: prefs.sms,
      push: prefs.push,
      whatsapp: prefs.whatsapp,
      whatsappPhone: prefs.whatsappPhone || user.phone,
      quietHoursStart: prefs.quietHoursStart || undefined,
      quietHoursEnd: prefs.quietHoursEnd || undefined,
    };
    user.updatedAt = new Date().toISOString();
    audit(
      db,
      actor,
      "reminders.preferences",
      "User",
      user.id,
      `Préférences rappels : SMS=${prefs.sms}, Push=${prefs.push}, WhatsApp=${prefs.whatsapp}.`,
    );
    return user.reminderPreferences;
  });
}

/* ------------------------------------------------------------------ */
/* Obligations fiscales & pénalités (BF-07 à BF-09, BF-11, BF-15)      */
/* ------------------------------------------------------------------ */

function computePaidMap(db: FiscalDatabase): Map<string, number> {
  const paidByObligation = new Map<string, number>();
  // Les paiements du lot Paiements (ariellePayments) sont la source de vérité.
  // `db.payments` n'est qu'un miroir de supervision : on ne le compte pas ici
  // pour éviter tout double comptage.
  for (const p of db.ariellePayments ?? []) {
    if (p.status !== "recorded") continue;
    paidByObligation.set(
      p.obligationId,
      (paidByObligation.get(p.obligationId) ?? 0) + p.amount,
    );
  }
  return paidByObligation;
}

export async function listObligationsWithStatus(
  merchantId = "m1",
  asOfDate = new Date(),
): Promise<ObligationWithStatus[]> {
  const db = await read();
  const paidByObligation = computePaidMap(db);
  return db.obligations
    .filter((o) => o.merchantId === merchantId)
    .map((o) => {
      const ruleSet =
        (o.ruleSetId ? db.ruleSets.find((r) => r.id === o.ruleSetId) : null) ??
        pickRuleSetForYear(db.ruleSets, o.fiscalYear) ??
        db.ruleSets[0] ??
        null;
      const paid = paidByObligation.get(o.id) ?? 0;
      return recomputeObligationStatus(o, paid, ruleSet, asOfDate);
    })
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0));
}

export async function getObligationDetail(
  obligationId: string,
  asOfDate = new Date(),
): Promise<{
  obligation: ObligationWithStatus;
  establishment: Establishment | null;
  payments: Payment[];
  reminders: ReminderDispatchRecord[];
} | null> {
  const db = await read();
  const raw = db.obligations.find((o) => o.id === obligationId);
  if (!raw) return null;

  const paidByObligation = computePaidMap(db);
  const ruleSet =
    (raw.ruleSetId ? db.ruleSets.find((r) => r.id === raw.ruleSetId) : null) ??
    pickRuleSetForYear(db.ruleSets, raw.fiscalYear) ??
    db.ruleSets[0] ??
    null;
  const obligation = recomputeObligationStatus(
    raw,
    paidByObligation.get(raw.id) ?? 0,
    ruleSet,
    asOfDate,
  );
  const establishment =
    db.establishments.find((est) => est.id === raw.establishmentId) ?? null;
  const payments = (db.ariellePayments ?? []).filter((p) => p.obligationId === raw.id);
  const reminders = db.reminderLogs.filter((r) => r.obligationId === raw.id);

  return { obligation, establishment, payments, reminders };
}

export async function generateObligationsForMerchant(
  merchantId: string,
  year: number,
  actor: string,
  establishmentId?: string,
): Promise<{ created: number; skippedDuplicates: number }> {
  return mutate((db) => {
    const merchant = db.merchants.find((m) => m.id === merchantId);
    if (!merchant) throw new Error("Profil commerçant introuvable.");
    const ruleSet = pickRuleSetForYear(db.ruleSets, year) ?? db.ruleSets[0];
    if (!ruleSet) throw new Error("Aucun jeu de règles disponible.");

    const targets = db.establishments.filter(
      (est) => est.merchantId === merchantId && (!establishmentId || est.id === establishmentId),
    );
    if (targets.length === 0) throw new Error("Aucun établissement cible.");

    const existingKeys = new Set(
      db.obligations
        .filter((o) => o.merchantId === merchantId)
        .map((o) => `${o.establishmentId}:${o.taxType}:${o.periodLabel}`),
    );

    let created = 0;
    let skippedDuplicates = 0;

    for (const est of targets) {
      const generated = generateAnnualObligations({
        merchant,
        establishment: est,
        year,
        ruleSet,
      });
      for (const item of generated) {
        const key = `${item.establishmentId}:${item.taxType}:${item.periodLabel}`;
        if (existingKeys.has(key)) {
          skippedDuplicates += 1;
          continue;
        }
        existingKeys.add(key);
        db.obligations.push({
          ...item,
          id: `obl-${randomUUID().slice(0, 8)}`,
        });
        created += 1;
      }
    }

    audit(
      db,
      actor,
      "obligations.generate",
      "Merchant",
      merchantId,
      `Génération ${year} (${merchant.regime}) : ${created} créée(s), ${skippedDuplicates} déjà présente(s).`,
    );

    return { created, skippedDuplicates };
  });
}

export async function addManualObligation(
  merchantId: string,
  input: ManualObligationInput,
  actor: string,
): Promise<TaxObligation> {
  return mutate((db) => {
    const merchant = db.merchants.find((m) => m.id === merchantId);
    if (!merchant) throw new Error("Commerçant introuvable.");
    const est = db.establishments.find(
      (item) => item.id === input.establishmentId && item.merchantId === merchantId,
    );
    if (!est) throw new Error("Établissement introuvable.");

    const nowIso = new Date().toISOString();
    const obligation: TaxObligation = {
      id: `obl-${randomUUID().slice(0, 8)}`,
      merchantId,
      establishmentId: est.id,
      taxType: input.taxType,
      titleFr: input.titleFr,
      titleEn: input.titleEn?.trim() || input.titleFr,
      periodLabel: input.periodLabel,
      fiscalYear: input.fiscalYear,
      dueDate: input.dueDate,
      estimatedAmount: input.estimatedAmount,
      regime: merchant.regime,
      source: "manual",
      notes: input.notes || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.obligations.push(obligation);
    audit(
      db,
      actor,
      "obligations.create_manual",
      "TaxObligation",
      obligation.id,
      `Ajout manuel « ${obligation.titleFr} » (${obligation.dueDate}, ${obligation.estimatedAmount} FCFA).`,
    );
    return obligation;
  });
}

/* ------------------------------------------------------------------ */
/* Rappels automatiques & notifications (BF-12, BF-13, BF-14)          */
/* ------------------------------------------------------------------ */

export async function dispatchRemindersForDate(
  asOfDate: Date = new Date(),
  merchantFilterId?: string,
): Promise<{
  asOfDate: string;
  candidatesCount: number;
  sent: number;
  failed: number;
  records: ReminderDispatchRecord[];
}> {
  const db = await read();
  const paidMap = computePaidMap(db);
  const sentDedupeKeys = new Set(
    db.reminderLogs.filter((r) => r.status === "sent").map((r) => r.dedupeKey),
  );

  const merchants = merchantFilterId
    ? db.merchants.filter((m) => m.id === merchantFilterId)
    : db.merchants;

  const allCandidates: ReturnType<typeof computeDueReminderCandidates> = [];
  for (const merchant of merchants) {
    const owner = db.accounts.find((acc) => acc.id === merchant.ownerUserId);
    if (!owner) continue;
    const obs = db.obligations
      .filter((o) => o.merchantId === merchant.id)
      .map((o) => {
        const rules = pickRuleSetForYear(db.ruleSets, o.fiscalYear) ?? db.ruleSets[0] ?? null;
        return recomputeObligationStatus(o, paidMap.get(o.id) ?? 0, rules, asOfDate);
      });
    allCandidates.push(...computeDueReminderCandidates(obs, owner, sentDedupeKeys, asOfDate));
  }

  const createdRecords: ReminderDispatchRecord[] = [];
  let sent = 0;
  let failed = 0;

  for (const cand of allCandidates) {
    const delivery = await dispatchNotification({
      to: cand.recipient,
      channel: cand.channel,
      title: cand.titleFr,
      body: cand.messageFr,
    });
    const nowIso = new Date().toISOString();
    const record: ReminderDispatchRecord = {
      id: `rem-${randomUUID().slice(0, 8)}`,
      dedupeKey: cand.dedupeKey,
      userId: cand.userId,
      merchantId: cand.merchantId,
      obligationId: cand.obligationId,
      tier: cand.tier,
      channel: cand.channel,
      status: delivery.ok ? "sent" : "failed",
      messageFr: cand.messageFr,
      messageEn: cand.messageEn,
      provider: delivery.provider,
      externalId: delivery.externalId,
      error: delivery.error,
      sentAt: nowIso,
      createdAt: nowIso,
    };
    createdRecords.push(record);
    if (delivery.ok) sent += 1;
    else failed += 1;
  }

  if (createdRecords.length > 0) {
    await mutate((latestDb) => {
      const existingSent = new Set(
        latestDb.reminderLogs.filter((r) => r.status === "sent").map((r) => r.dedupeKey),
      );
      for (const rec of createdRecords) {
        if (rec.status === "sent" && existingSent.has(rec.dedupeKey)) continue;
        latestDb.reminderLogs.unshift(rec);
        latestDb.reminders.unshift({
          id: rec.id,
          channel: rec.channel,
          status: rec.status,
          sentAt: rec.sentAt,
        });
        if (rec.status === "sent") {
          existingSent.add(rec.dedupeKey);
          latestDb.notifications.unshift({
            id: `notif-${randomUUID().slice(0, 8)}`,
            userId: rec.userId,
            kind: "reminder",
            titleFr: `${rec.tier} · ${rec.channel.toUpperCase()}`,
            titleEn: `${rec.tier} · ${rec.channel.toUpperCase()}`,
            bodyFr: rec.messageFr,
            bodyEn: rec.messageEn,
            channel: rec.channel,
            relatedObligationId: rec.obligationId,
            createdAt: rec.createdAt,
          });
        }
      }
    });
  }

  return {
    asOfDate: asOfDate.toISOString().slice(0, 10),
    candidatesCount: allCandidates.length,
    sent,
    failed,
    records: createdRecords,
  };
}

export async function listReminderLogs(merchantId?: string, limit = 40): Promise<ReminderDispatchRecord[]> {
  const db = await read();
  const filtered = merchantId
    ? db.reminderLogs.filter((r) => r.merchantId === merchantId)
    : db.reminderLogs;
  return filtered.slice(0, limit);
}

export async function listUserNotifications(userId: string, limit = 30): Promise<UserNotification[]> {
  const db = await read();
  return db.notifications
    .filter((n) => n.userId === userId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, limit);
}

export async function markNotificationRead(userId: string, notificationId: string): Promise<void> {
  await mutate((db) => {
    const notif = db.notifications.find(
      (n) => n.id === notificationId && n.userId === userId,
    );
    if (notif && !notif.readAt) {
      notif.readAt = new Date().toISOString();
    }
  });
}

/* ------------------------------------------------------------------ */
/* Back-office comptes & diffusions (BF-42, BF-43)                     */
/* ------------------------------------------------------------------ */

export async function listAccounts(): Promise<AccountUser[]> {
  const db = await read();
  return [...db.accounts].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function setAccountStatus(
  userId: string,
  status: UserStatus,
  reason: string | undefined,
  actor: string,
): Promise<AccountUser> {
  return mutate((db) => {
    const account = db.accounts.find((acc) => acc.id === userId);
    if (!account) throw new Error("Compte utilisateur introuvable.");
    const nowIso = new Date().toISOString();

    account.status = status;
    account.updatedAt = nowIso;
    if (status === "suspended") {
      account.suspendedReason = reason?.trim() || "Suspension administrative";
      account.suspendedAt = nowIso;
      account.suspendedBy = actor;
      // Révoquer immédiatement toute session active de l'utilisateur suspendu.
      for (const s of db.sessions) {
        if (s.userId === account.id && !s.revokedAt) {
          s.revokedAt = nowIso;
        }
      }
      audit(
        db,
        actor,
        "user.suspend",
        "User",
        account.id,
        `Suspension du compte ${account.phone} : ${account.suspendedReason}.`,
      );
    } else {
      account.suspendedReason = undefined;
      account.suspendedAt = undefined;
      account.suspendedBy = undefined;
      audit(
        db,
        actor,
        "user.reactivate",
        "User",
        account.id,
        `Réactivation du compte ${account.phone}.`,
      );
    }

    syncSupervisionUsers(db);
    return account;
  });
}

export async function listBroadcasts(limit = 30): Promise<BroadcastMessage[]> {
  const db = await read();
  return [...db.broadcasts]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, limit);
}

export async function createAndSendBroadcast(
  input: BroadcastInput,
  actor: string,
): Promise<BroadcastMessage> {
  const db = await read();
  const recipients = resolveBroadcastRecipients(db.accounts, input.target);
  if (recipients.length === 0) {
    throw new Error("Aucun destinataire ne correspond aux critères sélectionnés.");
  }

  let sentCount = 0;
  let failedCount = 0;
  const nowIso = new Date().toISOString();
  const broadcastId = `bc-${randomUUID().slice(0, 8)}`;

  const notificationsToAdd: UserNotification[] = [];
  for (const user of recipients) {
    for (const channel of input.channels) {
      const to =
        channel === "email" ? user.email ?? user.phone : user.phone;
      const delivery = await dispatchNotification({
        to,
        channel,
        title: input.title,
        body: input.body,
      });
      if (delivery.ok) sentCount += 1;
      else failedCount += 1;
    }
    if (input.channels.includes("in_app")) {
      notificationsToAdd.push({
        id: `notif-${randomUUID().slice(0, 8)}`,
        userId: user.id,
        kind: "broadcast",
        titleFr: input.title,
        titleEn: input.title,
        bodyFr: input.body,
        bodyEn: input.body,
        channel: "in_app",
        broadcastId,
        createdAt: nowIso,
      });
    }
  }

  const broadcast: BroadcastMessage = {
    id: broadcastId,
    title: input.title,
    body: input.body,
    channels: input.channels,
    target: input.target,
    recipientCount: recipients.length,
    sentCount,
    failedCount,
    createdBy: actor,
    createdAt: nowIso,
  };

  await mutate((latestDb) => {
    latestDb.broadcasts.unshift(broadcast);
    for (const n of notificationsToAdd) {
      latestDb.notifications.unshift(n);
    }
    audit(
      latestDb,
      actor,
      "broadcast.send",
      "BroadcastMessage",
      broadcast.id,
      `Diffusion « ${broadcast.title} » vers ${broadcast.recipientCount} compte(s) (${broadcast.channels.join(", ")}).`,
    );
  });

  return broadcast;
}

/* ------------------------------------------------------------------ */
/* Paiements, documents Arielle (BF-16 à BF-26)                        */
/* ------------------------------------------------------------------ */

/**
 * Miroir de supervision (BF-44) : `db.payments` est dérivé des paiements
 * réellement enregistrés. Il n'est jamais saisi à la main.
 */
/**
 * Vérifie qu'un paiement porte sur une obligation de l'espace commerçant.
 * Les obligations historiques du lot Paiements n'ont pas de `merchantId` :
 * elles restent accessibles à tout compte authentifié pour la démo.
 */
function assertPaymentBelongsToMerchant(
  db: FiscalDatabase,
  payment: Payment,
  merchantId: string,
): void {
  const generated = db.obligations.find((item) => item.id === payment.obligationId);
  if (generated && generated.merchantId !== merchantId) {
    throw new Error("Ce paiement n'appartient pas à votre espace.");
  }
}

function syncSupervisionPayment(db: FiscalDatabase, payment: Payment): void {  db.payments ??= [];
  const index = db.payments.findIndex((item) => item.id === payment.id);
  if (payment.status === "cancelled") {
    if (index >= 0) db.payments.splice(index, 1);
    return;
  }
  const mirrored: SupervisionPayment = {
    id: payment.id,
    amount: payment.amount,
    date: payment.date,
    obligationId: payment.obligationId,
    method: payment.method,
    reference: payment.reference,
  };
  if (index >= 0) db.payments[index] = mirrored;
  else db.payments.push(mirrored);
}

export async function listObligations(asOfDate = new Date()): Promise<Obligation[]> {
  const db = await read();
  const payments = db.ariellePayments ?? [];
  const paidByObligation = computePaidMap(db);
  const today = asOfDate.toISOString().slice(0, 10);

  const statusFor = (dueDate: string, amountDue: number, paid: number): Obligation["status"] => {
    if (paid >= amountDue) return "paid";
    if (paid > 0) return dueDate < today ? "late" : "partially_paid";
    return dueDate < today ? "late" : "due";
  };

  const generated: Obligation[] = db.obligations.map((obligation) => {
    const labels = TAX_TYPE_LABELS[obligation.taxType] ?? {
      fr: obligation.taxType,
      en: obligation.taxType,
    };
    const paid = paidByObligation.get(obligation.id) ?? 0;
    return {
      id: obligation.id,
      taxType: obligation.taxType,
      taxTypeLabelFr: labels.fr,
      taxTypeLabelEn: labels.en,
      period: obligation.periodLabel,
      dueDate: obligation.dueDate,
      amountDue: obligation.estimatedAmount,
      status: statusFor(obligation.dueDate, obligation.estimatedAmount, paid),
      createdAt: obligation.createdAt,
      updatedAt: obligation.updatedAt,
    };
  });

  // Compatibilité : les obligations créées par le lot Paiements restent visibles.
  const legacy: Obligation[] = (db.arielleObligations ?? []).map((obligation) => {
    const paid = payments
      .filter((payment) => payment.status === "recorded" && payment.obligationId === obligation.id)
      .reduce((sum, payment) => sum + payment.amount, 0);
    return {
      ...obligation,
      status:
        obligation.status === "cancelled"
          ? "cancelled"
          : statusFor(obligation.dueDate, obligation.amountDue, paid),
    };
  });

  const merged = new Map<string, Obligation>();
  for (const obligation of [...generated, ...legacy]) {
    if (!merged.has(obligation.id)) merged.set(obligation.id, obligation);
  }
  return [...merged.values()].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

const TAX_TYPE_LABELS: Record<string, { fr: string; en: string }> = {
  IGS: { fr: "Impôt Général Synthétique (IGS)", en: "General Synthetic Tax (IGS)" },
  REEL_MENSUEL: { fr: "Déclaration mensuelle", en: "Monthly return" },
  DSF_ANNUELLE: { fr: "Déclaration statistique et fiscale (DSF)", en: "Annual statistical & tax return (DSF)" },
  PATENTE: { fr: "Patente", en: "Business licence" },
  TAXE_COMMUNALE: { fr: "Taxe communale", en: "Municipal tax" },
  AUTRE: { fr: "Autre impôt", en: "Other tax" },
};

export async function listPayments(obligationId?: string): Promise<Payment[]> {
  const db = await read();
  const payments = db.ariellePayments ?? [];
  return (obligationId ? payments.filter((payment) => payment.obligationId === obligationId) : payments)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function getPayment(id: string): Promise<Payment | null> {
  const db = await read();
  return (db.ariellePayments ?? []).find((payment) => payment.id === id) ?? null;
}

export async function createPayment(input: PaymentInput, actor = "usager-demo", merchantId?: string): Promise<Payment> {
  return mutate((db) => {
    const generated = db.obligations.find((obligation) => obligation.id === input.obligationId);
    const legacy = (db.arielleObligations ?? []).some(
      (obligation) => obligation.id === input.obligationId,
    );
    if (!generated && !legacy) {
      throw new Error("Obligation introuvable.");
    }
    if (merchantId && generated && generated.merchantId !== merchantId) {
      throw new Error("Cette obligation n'appartient pas à votre espace.");
    }
    db.ariellePayments ??= [];
    const now = new Date().toISOString();
    const existing = input.clientId
      ? db.ariellePayments.find((payment) => payment.clientId === input.clientId)
      : undefined;
    if (existing) return existing;
    const payment: Payment = {
      id: randomUUID(),
      obligationId: input.obligationId,
      amount: input.amount,
      date: input.date,
      method: input.method,
      reference: input.reference,
      proofKey: input.proofKey,
      proofName: input.proofName,
      status: "recorded",
      clientId: input.clientId ?? randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    db.ariellePayments.push(payment);
    syncSupervisionPayment(db, payment);
    audit(db, actor, "payment.create", "Payment", payment.id, `Paiement de ${payment.amount} FCFA enregistré.`);
    return payment;
  });
}

export async function updatePayment(id: string, input: PaymentUpdateInput, actor = "usager-demo", merchantId?: string): Promise<Payment> {
  return mutate((db) => {
    const payment = (db.ariellePayments ?? []).find((item) => item.id === id);
    if (!payment) throw new Error("Paiement introuvable.");
    if (payment.status === "cancelled") throw new Error("Un paiement annulé ne peut pas être modifié.");
    if (merchantId) assertPaymentBelongsToMerchant(db, payment, merchantId);
    Object.assign(payment, input, { updatedAt: new Date().toISOString() });
    syncSupervisionPayment(db, payment);
    audit(db, actor, "payment.update", "Payment", payment.id, "Modification du paiement.");
    return payment;
  });
}

export async function cancelPayment(id: string, actor = "usager-demo", merchantId?: string): Promise<Payment> {
  return mutate((db) => {
    const payment = (db.ariellePayments ?? []).find((item) => item.id === id);
    if (!payment) throw new Error("Paiement introuvable.");
    if (merchantId) assertPaymentBelongsToMerchant(db, payment, merchantId);
    if (payment.status === "cancelled") return payment;
    const now = new Date().toISOString();
    payment.status = "cancelled";
    payment.cancelledAt = now;
    payment.cancelledBy = actor;
    payment.updatedAt = now;
    syncSupervisionPayment(db, payment);
    audit(db, actor, "payment.cancel", "Payment", payment.id, `Paiement de ${payment.amount} FCFA annulé.`);
    return payment;
  });
}

export async function listDocuments(): Promise<Document[]> {
  const db = await read();
  return [...(db.documents ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getDocument(id: string): Promise<Document | null> {
  const db = await read();
  return (db.documents ?? []).find((document) => document.id === id) ?? null;
}

export async function createDocument(input: DocumentInput, actor = "usager-demo"): Promise<Document> {
  return mutate((db) => {
    db.documents ??= [];
    const now = new Date().toISOString();
    const document: Document = { id: randomUUID(), type: input.type, name: input.name, fileKey: input.fileKey, fileName: input.fileName, issuedAt: input.issuedAt, expiresAt: input.expiresAt, createdAt: now, updatedAt: now };
    db.documents.push(document);
    audit(db, actor, "document.create", "Document", document.id, `Ajout du document « ${document.name} ».`);
    return document;
  });
}

export async function updateDocument(id: string, input: DocumentInput, actor = "usager-demo"): Promise<Document> {
  return mutate((db) => {
    const document = (db.documents ?? []).find((item) => item.id === id);
    if (!document) throw new Error("Document introuvable.");
    Object.assign(document, input, { updatedAt: new Date().toISOString() });
    audit(db, actor, "document.update", "Document", document.id, `Modification du document « ${document.name} ».`);
    return document;
  });
}

export async function deleteDocument(id: string, actor = "usager-demo"): Promise<void> {
  await mutate((db) => {
    const document = (db.documents ?? []).find((item) => item.id === id);
    if (!document) throw new Error("Document introuvable.");
    db.documents = (db.documents ?? []).filter((item) => item.id !== id);
    audit(db, actor, "document.delete", "Document", id, `Suppression du document « ${document.name} ».`);
  });
}
