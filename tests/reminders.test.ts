import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computeDueReminderCandidates } from "@/lib/domain/reminders";
import type { AccountUser, ObligationWithStatus } from "@/lib/domain/types";

let tempDir = "";
let originalCwd = "";

beforeEach(async () => {
  originalCwd = process.cwd();
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "fiscam-rem-test-"));
  process.chdir(tempDir);
  vi.resetModules();
});

afterEach(async () => {
  process.chdir(originalCwd);
  await fs.rm(tempDir, { recursive: true, force: true });
});

const baseUser: AccountUser = {
  id: "u1",
  phone: "+237 670 00 00 01",
  fullName: "Amadou Foka",
  role: "OWNER",
  locale: "fr",
  status: "active",
  city: "Douala",
  regime: "IGS",
  merchantId: "m1",
  reminderPreferences: { sms: true, push: true, whatsapp: false, email: false },
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const makeObl = (dueDate: string, status: ObligationWithStatus["status"] = "due"): ObligationWithStatus => ({
  id: `obl-${dueDate}`,
  merchantId: "m1",
  establishmentId: "est-1",
  taxType: "IGS",
  titleFr: "IGS 2026",
  titleEn: "IGS 2026",
  periodLabel: "2026",
  fiscalYear: 2026,
  dueDate,
  estimatedAmount: 100_000,
  regime: "IGS",
  source: "generated",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  paidAmount: status === "paid" ? 100_000 : 0,
  remainingAmount: status === "paid" ? 0 : 100_000,
  status,
  penalty: null,
});

describe("moteur de rappels J-7, J-3, J-1 et alerte J+1 (BF-12, BF-13, BF-14)", () => {
  it("déclenche exactement J-7, J-3, J-1 et J+1 et ignore les obligations soldées", () => {
    const asOf = new Date("2026-12-06T12:00:00Z");
    const obs = [
      makeObl("2026-12-13", "upcoming"), // J-7
      makeObl("2026-12-09", "due"),      // J-3
      makeObl("2026-12-07", "due"),      // J-1
      makeObl("2026-12-05", "overdue"),  // J+1
      makeObl("2026-12-13", "paid"),     // soldée -> ignorée
    ];

    const cands = computeDueReminderCandidates(obs, baseUser, new Set(), asOf);
    // 4 obligations actives × 2 canaux (sms, push) = 8
    expect(cands).toHaveLength(8);
    expect(cands.map((c) => c.tier)).toContain("J-7");
    expect(cands.map((c) => c.tier)).toContain("J-3");
    expect(cands.map((c) => c.tier)).toContain("J-1");
    expect(cands.map((c) => c.tier)).toContain("J+1");
    expect(cands.some((c) => c.channel === "whatsapp")).toBe(false);
  });

  it("active WhatsApp uniquement lorsque l'utilisateur l'a activé (BF-14)", () => {
    const asOf = new Date("2026-12-06T12:00:00Z");
    const waUser: AccountUser = {
      ...baseUser,
      reminderPreferences: { sms: true, push: false, whatsapp: true, email: true, whatsappPhone: "+237 699 00 00 00" },
    };
    const cands = computeDueReminderCandidates([makeObl("2026-12-13")], waUser, new Set(), asOf);
    expect(cands.map((c) => c.channel)).toEqual(["sms", "whatsapp", "email"]);
    expect(cands[1].recipient).toBe("+237 699 00 00 00");
  });

  it("garantit la non-duplication lors d'exécutions répétées via le dépôt (BF-12)", async () => {
    const repo = await import("@/lib/store/repository");
    const asOf = new Date("2026-12-06T12:00:00Z");

    const first = await repo.dispatchRemindersForDate(asOf, "m1");
    expect(first.sent).toBeGreaterThan(0);

    const replay = await repo.dispatchRemindersForDate(asOf, "m1");
    expect(replay.candidatesCount).toBe(0);
    expect(replay.sent).toBe(0);
  });
});
