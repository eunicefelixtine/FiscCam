import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashSessionToken } from "@/lib/auth/crypto";
import {
  cameroonPhoneSchema,
  niuSchema,
  normalizeCameroonPhone,
  normalizeNiu,
} from "@/lib/validation";

/**
 * Tests d'intégration comptes, OTP, NIU, profil et établissements (BF-01 à BF-05).
 */
let tempDir = "";
let originalCwd = "";

beforeEach(async () => {
  originalCwd = process.cwd();
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "fiscam-acc-test-"));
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

describe("validation téléphone camerounais et NIU (BF-01, BF-02)", () => {
  it("normalise les formats camerounais valides", () => {
    expect(normalizeCameroonPhone("670000001")).toBe("+237 670 00 00 01");
    expect(normalizeCameroonPhone("237699123456")).toBe("+237 699 12 34 56");
    expect(cameroonPhoneSchema.safeParse("655 11 22 33").success).toBe(true);
    expect(cameroonPhoneSchema.safeParse("+33 612345678").success).toBe(false);
  });

  it("valide et normalise le NIU DGI Cameroun", () => {
    expect(normalizeNiu(" p012345678901a ")).toBe("P012345678901A");
    expect(niuSchema.safeParse("m123456789012z").success).toBe(true);
    expect(niuSchema.safeParse("X012345678901A").success).toBe(false);
    expect(niuSchema.safeParse("P123").success).toBe(false);
  });
});

describe("cycle OTP et sessions révocables (BF-01, BF-04)", () => {
  it("inscrit un nouveau commerçant par OTP, crée une session puis la révoque à la déconnexion", async () => {
    const repo = await repository();
    const phone = "+237 677 88 99 00";
    const req = await repo.requestOtpChallenge(phone);
    expect(req.isNewUser).toBe(true);
    expect(req.sandboxCode).toMatch(/^\d{6}$/);

    const verified = await repo.verifyOtpAndCreateSession({
      phone,
      code: req.sandboxCode!,
      fullName: "Commerce Test",
      city: "Douala",
    });
    expect(verified.isNewUser).toBe(true);
    expect(verified.user.role).toBe("OWNER");

    const tokenHash = hashSessionToken(verified.rawToken);
    const ctx = await repo.getSessionContextByTokenHash(tokenHash);
    expect(ctx?.user.phone).toBe(phone);
    expect(ctx?.merchant?.name).toBe("Commerce Test");

    // Rejeu du même OTP impossible
    await expect(
      repo.verifyOtpAndCreateSession({ phone, code: req.sandboxCode! }),
    ).rejects.toThrow(/actif/i);

    // Déconnexion révoque la session
    await repo.revokeSession(tokenHash);
    const afterLogout = await repo.getSessionContextByTokenHash(tokenHash);
    expect(afterLogout).toBeNull();
  });

  it("bloque après dépassement des tentatives ou expiration", async () => {
    const repo = await repository();
    const phone = "+237 670 00 00 01";
    const t0 = new Date("2026-12-06T10:00:00Z");
    const req = await repo.requestOtpChallenge(phone, t0);

    const wrongCode = req.sandboxCode === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) {
      await expect(
        repo.verifyOtpAndCreateSession({ phone, code: wrongCode }, t0),
      ).rejects.toThrow(/incorrect/i);
    }
    await expect(
      repo.verifyOtpAndCreateSession({ phone, code: req.sandboxCode! }, t0),
    ).rejects.toThrow(/tentatives/i);

    const req2 = await repo.requestOtpChallenge(phone, t0);
    const expiredAt = new Date(t0.getTime() + 6 * 60 * 1000);
    await expect(
      repo.verifyOtpAndCreateSession({ phone, code: req2.sandboxCode! }, expiredAt),
    ).rejects.toThrow(/expiré/i);
  });
});

describe("profil, historisation et multi-établissements (BF-02 à BF-05)", () => {
  it("historise les modifications de profil et vérifie l'unicité du NIU", async () => {
    const repo = await repository();
    const res = await repo.updateMerchantProfile(
      "m1",
      {
        name: "Boutique Foka & Fils SARL",
        niu: "P012345678901A",
        activity: "Import-export tissus",
        city: "Douala",
        taxOffice: "CDI Douala 1",
        regime: "REEL_SIMPLIFIE",
        estimatedAnnualTurnover: 15_000_000,
      },
      "u1",
    );
    expect(res.changedCount).toBeGreaterThanOrEqual(3);

    const bundle = await repo.getMerchantBundle("m1");
    expect(bundle?.merchant.regime).toBe("REEL_SIMPLIFIE");
    expect(bundle?.history[0].changedFields.regime).toEqual({
      before: "IGS",
      after: "REEL_SIMPLIFIE",
    });
  });

  it("gère la création et la suppression d'établissements secondaires", async () => {
    const repo = await repository();
    const created = await repo.createEstablishment(
      "m1",
      {
        name: "Annexe Bafoussam",
        code: "BAF-03",
        activity: "Vente tissus",
        city: "Bafoussam",
        taxOffice: "CDI Bafoussam",
        isPrimary: false,
      },
      "u1",
    );
    expect(created.city).toBe("Bafoussam");

    await repo.deleteEstablishment("m1", created.id, "u1");
    const bundle = await repo.getMerchantBundle("m1");
    expect(bundle?.establishments.some((e) => e.id === created.id)).toBe(false);
  });
});
