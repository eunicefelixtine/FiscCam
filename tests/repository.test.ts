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

describe("base locale et règles (BF-41)", () => {
  it("initialise la base avec les jeux de démonstration", async () => {
    const repo = await repository();
    const ruleSets = await repo.listRuleSets();
    expect(ruleSets.length).toBeGreaterThanOrEqual(2);
    expect(ruleSets[0].year).toBeGreaterThanOrEqual(ruleSets[1].year);
  });

  it("refuse de modifier une version publiée", async () => {
    const repo = await repository();
    const draft = (await repo.listRuleSets()).find((rules) => rules.status === "draft")!;
    const published = await repo.publishRuleSet(draft.id, "test@fiscam.cm");
    expect(published.status).toBe("published");

    const input = {
      year: published.year,
      source: published.source,
      sourceDate: published.sourceDate,
      notesFr: published.notesFr,
      notesEn: published.notesEn,
      igsBrackets: published.igsBrackets,
      reelSimplifieRate: published.reelSimplifieRate,
      reelSimplifieMinimum: published.reelSimplifieMinimum,
      tvaRate: published.tvaRate,
      penalties: published.penalties,
      deadlines: published.deadlines,
    };
    await expect(repo.updateRuleSet(published.id, input, "test@fiscam.cm")).rejects.toThrow(
      /brouillon/i,
    );
  });

  it("archive l'ancienne version publiée lors d'une nouvelle publication", async () => {
    const repo = await repository();
    const draft = (await repo.listRuleSets()).find((rules) => rules.status === "draft")!;
    await repo.publishRuleSet(draft.id, "test@fiscam.cm");

    const newVersion = await repo.createRuleSetVersion(
      {
        year: draft.year,
        source: "Loi de finances — version test",
        sourceDate: "2026-02-01",
        notesFr: "",
        notesEn: "",
        igsBrackets: draft.igsBrackets,
        reelSimplifieRate: 0.06,
        reelSimplifieMinimum: draft.reelSimplifieMinimum,
        tvaRate: draft.tvaRate,
        penalties: draft.penalties,
        deadlines: draft.deadlines,
      },
      "test@fiscam.cm",
    );
    expect(newVersion.version).toBe(draft.version + 1);
    await repo.publishRuleSet(newVersion.id, "test@fiscam.cm");

    const all = await repo.listRuleSets();
    const sameYear = all.filter((rules) => rules.year === draft.year);
    expect(sameYear.filter((rules) => rules.status === "published")).toHaveLength(1);
    expect(sameYear.filter((rules) => rules.status === "archived").length).toBeGreaterThanOrEqual(1);
  });

  it("journalise les actions d'administration", async () => {
    const repo = await repository();
    const draft = (await repo.listRuleSets()).find((rules) => rules.status === "draft")!;
    await repo.publishRuleSet(draft.id, "audit@fiscam.cm");
    const logs = await repo.listAuditLogs();
    expect(logs[0].action).toBe("rules.publish");
    expect(logs[0].actor).toBe("audit@fiscam.cm");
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
