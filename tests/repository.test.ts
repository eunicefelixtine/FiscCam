import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Tests d'intégration du dépôt de données (BF-31, BF-33, BF-41).
 * Chaque test travaille dans un répertoire temporaire isolé.
 */
let tempDir = "";
let originalCwd = "";

beforeEach(async () => {
  originalCwd = process.cwd();
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "fiscam-test-"));
  process.chdir(tempDir);
  vi.resetModules();
});

afterEach(async () => {
  process.chdir(originalCwd);
  await fs.rm(tempDir, { recursive: true, force: true });
});

async function repository() {
  return import("@/lib/store/repository");
}

const sale = (clientId: string, amount = 25_000) => ({
  clientId,
  date: "2026-11-20",
  label: "Vente test",
  categoryId: "vente_marchandises",
  amount,
});

function rulesInput(rules: Awaited<ReturnType<Awaited<ReturnType<typeof repository>>["listRuleSets"]>>[number]) {
  return {
    year: rules.year,
    source: rules.source,
    sourceDate: rules.sourceDate,
    notesFr: rules.notesFr,
    notesEn: rules.notesEn,
    igsBrackets: rules.igsBrackets,
    igsCacRate: rules.igsCacRate,
    igsCgaReductionRate: rules.igsCgaReductionRate,
    igsProfessionalTurnoverThreshold: rules.igsProfessionalTurnoverThreshold,
    reelIsRate: rules.reelIsRate,
    reelCacRate: rules.reelCacRate,
    reelAdvanceRate: rules.reelAdvanceRate,
    tvaRate: rules.tvaRate,
    penalties: rules.penalties,
    deadlines: rules.deadlines,
  };
}

describe("base locale et règles (BF-41)", () => {
  it("initialise la base avec les jeux de démonstration", async () => {
    const repo = await repository();
    const ruleSets = await repo.listRuleSets();
    expect(ruleSets.length).toBeGreaterThanOrEqual(2);
    expect(ruleSets[0].year).toBeGreaterThanOrEqual(ruleSets[1].year);
    expect(ruleSets.some((rules) => rules.status === "published")).toBe(true);
  });

  it("refuse de modifier une version publiée", async () => {
    const repo = await repository();
    const published = (await repo.listRuleSets()).find((rules) => rules.status === "published")!;
    await expect(
      repo.updateRuleSet(published.id, rulesInput(published), "test@fiscam.cm"),
    ).rejects.toThrow(/brouillon/i);
  });

  it("archive l'ancienne version publiée lors d'une nouvelle publication", async () => {
    const repo = await repository();
    const published = (await repo.listRuleSets()).find((rules) => rules.status === "published")!;

    const newVersion = await repo.createRuleSetVersion(
      {
        ...rulesInput(published),
        source: "Loi de finances — version test",
        sourceDate: "2026-02-01",
      },
      "test@fiscam.cm",
    );
    expect(newVersion.version).toBe(published.version + 1);
    await repo.publishRuleSet(newVersion.id, "test@fiscam.cm");

    const all = await repo.listRuleSets();
    const sameYear = all.filter((rules) => rules.year === published.year);
    expect(sameYear.filter((rules) => rules.status === "published")).toHaveLength(1);
    expect(sameYear.filter((rules) => rules.status === "archived").length).toBeGreaterThanOrEqual(1);
  });

  it("journalise les actions d'administration", async () => {
    const repo = await repository();
    const published = (await repo.listRuleSets()).find((rules) => rules.status === "published")!;
    const draft = await repo.createRuleSetVersion(rulesInput(published), "audit@fiscam.cm");
    await repo.publishRuleSet(draft.id, "audit@fiscam.cm");
    const logs = await repo.listAuditLogs();
    expect(logs[0].action).toBe("rules.publish");
    expect(logs[0].actor).toBe("audit@fiscam.cm");
  });
});

describe("paiements unifiés (BF-16)", () => {
  it("rattache un paiement aux obligations générées et met à jour le solde", async () => {
    const repo = await repository();
    const obligations = await repo.listObligations();
    const target = obligations.find((obligation) => obligation.taxType === "IGS")!;
    const payment = await repo.createPayment(
      {
        obligationId: target.id,
        amount: 10_000,
        date: "2026-12-06",
        method: "cash",
      },
      "test@fiscam.cm",
      target.id.startsWith("obl-") ? "m1" : undefined,
    );
    const payments = await repo.listPayments(target.id);
    expect(payments.map((item) => item.id)).toContain(payment.id);
    const refreshed = (await repo.listObligations()).find((item) => item.id === target.id)!;
    expect(["partially_paid", "paid", "late"]).toContain(refreshed.status);
  });

  it("refuse une obligation d'un autre commerçant", async () => {
    const repo = await repository();
    const obligations = await repo.listObligations();
    const target = obligations.find((obligation) => obligation.id.startsWith("obl-"))!;
    await expect(
      repo.createPayment(
        { obligationId: target.id, amount: 1_000, date: "2026-12-06", method: "cash" },
        "test@fiscam.cm",
        "autre-merchant",
      ),
    ).rejects.toThrow(/appartient/i);
  });
});

describe("synchronisation hors ligne (BF-31)", () => {
  it("accepte un lot et déduplique un rejeu", async () => {
    const repo = await repository();
    const batch = {
      sales: [sale("client-a"), sale("client-b", 40_000)],
      expenses: [
        {
          clientId: "client-c",
          date: "2026-11-21",
          label: "Achat test",
          categoryId: "achat_marchandises",
          amount: 12_000,
        },
      ],
    };

    const first = await repo.syncOfflineBatch(batch);
    expect(first).toEqual({ acceptedSales: 2, acceptedExpenses: 1, duplicates: 0 });

    const replay = await repo.syncOfflineBatch(batch);
    expect(replay).toEqual({ acceptedSales: 0, acceptedExpenses: 0, duplicates: 3 });

    const { sales } = await repo.listOperations();
    expect(sales.filter((item) => item.clientId.startsWith("client-"))).toHaveLength(2);
    expect(sales.find((item) => item.clientId === "client-a")?.syncedFromOffline).toBe(true);
  });

  it("refuse une catégorie de dépense inconnue", async () => {
    const repo = await repository();
    await expect(
      repo.syncOfflineBatch({
        sales: [],
        expenses: [
          {
            clientId: "client-x",
            date: "2026-11-21",
            label: "Inconnue",
            categoryId: "pas_une_categorie",
            amount: 1_000,
          },
        ],
      }),
    ).rejects.toThrow(/invalide/i);
  });
});

describe("factures (BF-33)", () => {
  it("crée une facture numérotée avec TVA calculée", async () => {
    const repo = await repository();
    const invoice = await repo.createInvoice({
      clientName: "Client test",
      date: "2026-11-25",
      exempt: false,
      lines: [{ description: "Prestation", quantity: 2, unitPriceHT: 50_000 }],
    });
    expect(invoice.number).toBe("FC-2026-0003");
    expect(invoice.totalHT).toBe(100_000);
    expect(invoice.tvaAmount).toBe(19_250);
    expect(invoice.totalTTC).toBe(119_250);
    const stored = await repo.getInvoice(invoice.id);
    expect(stored?.clientName).toBe("Client test");
  });
});
