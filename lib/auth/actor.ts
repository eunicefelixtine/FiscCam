import type { Role } from "@/lib/domain/types";
import { AccessDeniedError, hasPermission, type Permission } from "@/lib/domain/accounts";
import { getCurrentSession } from "./session";

/**
 * Identité d'acteur pour la journalisation d'audit et contrôle RBAC (BF-06, BF-42, BF-43).
 *
 * Conserve `getActor()` synchrone pour la compatibilité ascendante avec le lot
 * TSEFACK Klein, et expose `getSessionActor()` / `requireAdminSessionActor()`
 * branchés sur la session signée HttpOnly du lot FOKAM Wilfried.
 */
export function getActor(): string {
  return process.env.FISCAM_ADMIN_ACTOR?.trim() || "admin@fiscam.cm (démo)";
}

export function isAdminRoleEnforced(): boolean {
  return process.env.FISCAM_ADMIN_AUTH === "enforced";
}

export interface SessionActorInfo {
  actor: string;
  role: Role | "DEMO_ADMIN";
  userId: string | null;
  isEnforced: boolean;
}

export async function getSessionActor(): Promise<SessionActorInfo> {
  const sessionCtx = await getCurrentSession();
  if (sessionCtx) {
    return {
      actor: `${sessionCtx.user.fullName} (${sessionCtx.user.phone})`,
      role: sessionCtx.effectiveRole,
      userId: sessionCtx.user.id,
      isEnforced: isAdminRoleEnforced(),
    };
  }
  return {
    actor: getActor(),
    role: "DEMO_ADMIN",
    userId: null,
    isEnforced: isAdminRoleEnforced(),
  };
}

export async function requireAdminSessionActor(
  permission: Permission = "admin.rules",
): Promise<SessionActorInfo> {
  const info = await getSessionActor();
  if (info.role === "DEMO_ADMIN") {
    if (info.isEnforced) {
      throw new AccessDeniedError(
        permission,
        "Connexion administrateur requise.",
      );
    }
    return info;
  }
  if (!hasPermission(info.role, permission)) {
    throw new AccessDeniedError(
      permission,
      "Accès refusé : droits administrateur requis.",
    );
  }
  return info;
}
