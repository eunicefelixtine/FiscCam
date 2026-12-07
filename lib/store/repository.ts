import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type {
  AuditLog,
  ExpenseOperation,
  SaleOperation,
  TaxRuleSet,
  Invoice,
  Document,
  Obligation,
  Payment,
} from "@/lib/domain/types";
import { buildInvoice, nextInvoiceNumber } from "@/lib/domain/operations";
import { pickRuleSetForYear } from "@/lib/domain/tax";
import { computeSupervisionMetrics, type SupervisionMetrics } from "@/lib/domain/supervision";
import { createSeedDatabase, type FiscalDatabase } from "@/lib/data/demo";
import type { DocumentInput, ExpenseInput, InvoiceInput, PaymentInput, PaymentUpdateInput, RuleSetInput, SaleInput } from "@/lib/validation";
import { getCategory } from "@/lib/domain/operations";

/**
 * Persistance locale du lot TSEFACK Klein.
 *
 * Le stockage est un fichier JSON versionné dans `.data/` (non commité). Cette
 * implémentation permet de livrer et de tester le lot sans dépendre de
 * PostgreSQL, tout en respectant le contrat de données décrit dans
 * `prisma/schema.prisma` pour l'intégration finale (NZEUTEM Eunice).
 * Remplacer ce module par un adaptateur Prisma ne change pas l'interface
 * exposée aux Server Actions.
 */

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "fiscam.json");

let queue: Promise<unknown> = Promise.resolve();

async function ensureFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify(createSeedDatabase(), null, 2), "utf8");
  }
}

async function read(): Promise<FiscalDatabase> {
  await ensureFile();
  const raw = await fs.readFile(DATA_FILE, "utf8");
  const parsed = JSON.parse(raw) as FiscalDatabase;
  // Tolérance pour les bases créées avant l'ajout des référentiels de supervision.
  parsed.users ??= [];
  parsed.reminders ??= [];
  parsed.payments ??= [];
  parsed.auditLogs ??= [];
  parsed.ariellePayments ??= [];
  parsed.obligations ??= [];
  parsed.documents ??= [];
  return parsed;
}

export async function readDb(): Promise<FiscalDatabase> {
  return read();
}

/** Sérialise les écritures pour éviter les corruptions de fichier. */
export async function mutate<T>(mutator: (db: FiscalDatabase) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await read();
    const result = await mutator(db);
    await fs.writeFile(DATA_FILE, JSON.stringify(db, null, 2), "utf8");
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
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
    payments: [
      ...db.payments,
      ...db.ariellePayments
        .filter((payment) => payment.status === "recorded")
        .map((payment) => ({ id: payment.id, amount: payment.amount, date: payment.date })),
    ],
    operations: [
      ...db.sales.map((sale) => ({ createdAt: sale.createdAt })),
      ...db.expenses.map((expense) => ({ createdAt: expense.createdAt })),
    ],
    invoices: db.invoices.map((invoice) => ({ totalTTC: invoice.totalTTC, date: invoice.date })),
  });
}

/* ------------------------------------------------------------------ */
/* Paiements, historique, documents (lot Arielle — BF-16 à BF-26)     */
/* ------------------------------------------------------------------ */

export async function listObligations(): Promise<Obligation[]> {
  const db = await read();
  return [...db.obligations].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export async function listPayments(obligationId?: string): Promise<Payment[]> {
  const db = await read();
  const items = obligationId
    ? db.ariellePayments.filter((payment) => payment.obligationId === obligationId)
    : db.ariellePayments;
  return [...items].sort((a, b) => b.date.localeCompare(a.date));
}

export async function getPayment(id: string): Promise<Payment | null> {
  const db = await read();
  return db.ariellePayments.find((payment) => payment.id === id) ?? null;
}

export async function createPayment(input: PaymentInput, actor = "usager-demo"):
  Promise<Payment> {
  return mutate((db) => {
    const obligation = db.obligations.find((item) => item.id === input.obligationId);
    if (!obligation) throw new Error("Obligation introuvable.");
    const now = new Date().toISOString();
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

    const existing = db.ariellePayments.find((item) => item.clientId === payment.clientId);
    if (existing) return existing;

    db.ariellePayments.push(payment);
    audit(db, actor, "payment.create", "Payment", payment.id,
      `Paiement de ${payment.amount} FCFA enregistré pour ${obligation.taxType}, échéance ${obligation.period}.`);
    return payment;
  });
}

export async function updatePayment(id: string, input: PaymentUpdateInput, actor = "usager-demo"):
  Promise<Payment> {
  return mutate((db) => {
    const payment = db.ariellePayments.find((item) => item.id === id);
    if (!payment) throw new Error("Paiement introuvable.");
    if (payment.status === "cancelled") throw new Error("Un paiement annulé ne peut pas être modifié.");

    const before = JSON.stringify({ amount: payment.amount, date: payment.date, method: payment.method, reference: payment.reference });
    Object.assign(payment, input, { updatedAt: new Date().toISOString() });
    const after = JSON.stringify({ amount: payment.amount, date: payment.date, method: payment.method, reference: payment.reference });
    audit(db, actor, "payment.update", "Payment", payment.id,
      `Modification du paiement ${before === after ? "sans changement identifié" : "des informations financières"}.`);
    return payment;
  });
}

export async function cancelPayment(id: string, actor = "usager-demo"): Promise<Payment> {
  return mutate((db) => {
    const payment = db.ariellePayments.find((item) => item.id === id);
    if (!payment) throw new Error("Paiement introuvable.");
    if (payment.status === "cancelled") return payment;

    const now = new Date().toISOString();
    payment.status = "cancelled";
    payment.cancelledAt = now;
    payment.cancelledBy = actor;
    payment.updatedAt = now;
    audit(db, actor, "payment.cancel", "Payment", payment.id,
      `Paiement de ${payment.amount} FCFA annulé. Le montant est retiré du solde.`);
    return payment;
  });
}

export async function listDocuments(): Promise<Document[]> {
  const db = await read();
  return [...db.documents].sort((a, b) => (b.createdAt < a.createdAt ? -1 : 1));
}

export async function getDocument(id: string): Promise<Document | null> {
  const db = await read();
  return db.documents.find((document) => document.id === id) ?? null;
}

export async function createDocument(input: DocumentInput, actor = "usager-demo"): Promise<Document> {
  return mutate((db) => {
    const now = new Date().toISOString();
    const document: Document = {
      id: randomUUID(),
      type: input.type,
      name: input.name,
      fileKey: input.fileKey,
      fileName: input.fileName,
      issuedAt: input.issuedAt,
      expiresAt: input.expiresAt,
      createdAt: now,
      updatedAt: now,
    };
    db.documents.push(document);
    audit(db, actor, "document.create", "Document", document.id,
      `Ajout du document « ${document.name} » (${document.type}).`);
    return document;
  });
}

export async function updateDocument(id: string, input: DocumentInput, actor = "usager-demo"): Promise<Document> {
  return mutate((db) => {
    const document = db.documents.find((item) => item.id === id);
    if (!document) throw new Error("Document introuvable.");
    Object.assign(document, input, { updatedAt: new Date().toISOString() });
    audit(db, actor, "document.update", "Document", document.id,
      `Modification des métadonnées du document « ${document.name} ».`);
    return document;
  });
}

export async function deleteDocument(id: string, actor = "usager-demo"): Promise<void> {
  await mutate((db) => {
    const document = db.documents.find((item) => item.id === id);
    if (!document) throw new Error("Document introuvable.");
    db.documents = db.documents.filter((item) => item.id !== id);
    audit(db, actor, "document.delete", "Document", id,
      `Suppression du document « ${document.name} ».`);
  });
}
