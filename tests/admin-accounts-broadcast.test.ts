import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashSessionToken } from "@/lib/auth/crypto";

let tempDir = "";
let originalCwd = "";

beforeEach(async () => {
  originalCwd = process.cwd();
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "fiscam-admin-test-"));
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

describe("administration des comptes (BF-42) et diffusions (BF-43)", () => {
  it("suspend un compte, révoque ses sessions actives, journalise l'action et met à jour BF-44", async () => {
    const repo = await repository();
    const login = await repo.loginDemoAccount("u1");
    const tokenHash = hashSessionToken(login.rawToken);
    expect(await repo.getSessionContextByTokenHash(tokenHash)).not.toBeNull();

    const suspended = await repo.setAccountStatus(
      "u1",
      "suspended",
      "Vérification documentaire",
      "admin@fiscam.cm",
    );
    expect(suspended.status).toBe("suspended");

    // La session de l'utilisateur suspendu doit être immédiatement inutilisable
    expect(await repo.getSessionContextByTokenHash(tokenHash)).toBeNull();

    const logs = await repo.listAuditLogs(5);
    expect(logs[0].action).toBe("user.suspend");

    const metrics = await repo.getSupervisionMetrics();
    expect(metrics.suspendedUsers).toBeGreaterThanOrEqual(2);

    await repo.setAccountStatus("u1", "active", undefined, "admin@fiscam.cm");
    const afterReactivate = await repo.listAccounts();
    expect(afterReactivate.find((u) => u.id === "u1")?.status).toBe("active");
  });

  it("cible et diffuse un message administrateur puis crée les notifications in-app (BF-43)", async () => {
    const repo = await repository();
    const bc = await repo.createAndSendBroadcast(
      {
        title: "Rappel Douala",
        body: "Pensez à déposer votre déclaration avant le 15.",
        channels: ["in_app", "sms"],
        target: { scope: "city", city: "Douala" },
      },
      "admin@fiscam.cm",
    );

    expect(bc.recipientCount).toBeGreaterThanOrEqual(3);
    expect(bc.sentCount).toBe(bc.recipientCount * 2);

    const notifs = await repo.listUserNotifications("u1");
    expect(notifs.some((n) => n.broadcastId === bc.id)).toBe(true);
  });
});
