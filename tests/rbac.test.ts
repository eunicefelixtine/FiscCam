import { describe, expect, it } from "vitest";
import { AccessDeniedError, assertPermission, hasPermission } from "@/lib/domain/accounts";
import { requireAdminSessionActor } from "@/lib/auth/actor";
import {
  requireAuthenticatedSession,
  resolveMerchantActionContext,
  sanitizeNextPath,
} from "@/lib/auth/session";

describe("contrôle d'accès par rôle RBAC (BF-06)", () => {
  it("autorise le propriétaire sur le profil, les établissements, l'équipe et les obligations", () => {
    expect(hasPermission("OWNER", "profile.write")).toBe(true);
    expect(hasPermission("OWNER", "team.write")).toBe(true);
    expect(hasPermission("OWNER", "obligations.write")).toBe(true);
    expect(hasPermission("OWNER", "admin.users")).toBe(false);
  });

  it("limite le comptable aux obligations et à la lecture du profil", () => {
    expect(hasPermission("ACCOUNTANT", "obligations.write")).toBe(true);
    expect(hasPermission("ACCOUNTANT", "profile.read")).toBe(true);
    expect(hasPermission("ACCOUNTANT", "profile.write")).toBe(false);
    expect(hasPermission("ACCOUNTANT", "team.write")).toBe(false);
    expect(hasPermission("ACCOUNTANT", "admin.rules")).toBe(false);
  });

  it("limite le caissier à la consultation", () => {
    expect(hasPermission("CASHIER", "obligations.read")).toBe(true);
    expect(hasPermission("CASHIER", "obligations.write")).toBe(false);
    expect(hasPermission("CASHIER", "profile.write")).toBe(false);
    expect(hasPermission("CASHIER", "admin.broadcasts")).toBe(false);
  });

  it("réserve les opérations back-office à l'administrateur et lève AccessDeniedError", () => {
    expect(hasPermission("ADMIN", "admin.rules")).toBe(true);
    expect(hasPermission("ADMIN", "admin.users")).toBe(true);
    expect(hasPermission("ADMIN", "admin.broadcasts")).toBe(true);
    expect(() => assertPermission("CASHIER", "admin.users")).toThrow(AccessDeniedError);
  });

  it("refuse toute action serveur sans session authentifiée active", async () => {
    await expect(resolveMerchantActionContext("profile.write")).rejects.toThrow(
      AccessDeniedError,
    );
    await expect(requireAuthenticatedSession()).rejects.toThrow(AccessDeniedError);
    await expect(requireAdminSessionActor("admin.rules")).rejects.toThrow(
      AccessDeniedError,
    );
  });

  it("valide le paramètre de redirection interne ?next= contre les redirections ouvertes", () => {
    expect(sanitizeNextPath("fr", "/fr/profil")).toBe("/fr/profil");
    expect(sanitizeNextPath("en", "/en/obligations?tab=1")).toBe("/en/obligations?tab=1");
    expect(sanitizeNextPath("fr", "https://evil.example/phish")).toBeNull();
    expect(sanitizeNextPath("fr", "//evil.example")).toBeNull();
    expect(sanitizeNextPath("fr", "/en/profil")).toBeNull();
  });
});
