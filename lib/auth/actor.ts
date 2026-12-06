import type { Role } from "@/lib/domain/types";
import { AccessDeniedError, hasPermission, type Permission } from "@/lib/domain/accounts";
import { getCurrentSession } from "./session";

/**
 * Identité d'acteur pour la journalisation d'audit et contrôle RBAC (BF-06, BF-42, BF-43).
 *
 * Par défaut, l'authentification stricte est activée (`FISCAM_ADMIN_AUTH !== "demo"`).
 * Sans session valide, aucun accès administrateur ni fallback démo n'est accordé.
 */
export function getActor(): string {
  return process.env.FISCAM_ADMIN_ACTOR?.trim() || "admin@fiscam.cm";
}

export function isAdminRoleEnforced(): boolean {
  return process.env.FISCAM_ADMIN_AUTH !== "demo";
}

export interface SessionActorInfo {
  actor: string;
  role: Role | null;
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
    role: null,
    userId: null,
    isEnforced: isAdminRoleEnforced(),
  };
}

export async function requireAdminSessionActor(
  permission: Permission = "admin.rules",
): Promise<SessionActorInfo> {
  const info = await getSessionActor();
  if (!info.role) {
    throw new AccessDeniedError(
      permission,
      "Connexion administrateur requise pour effectuer cette action.",
    );
  }
  if (!hasPermission(info.role, permission)) {
    throw new AccessDeniedError(
      permission,
      "Accès refusé : droits administrateur requis.",
    );
  }
  return info;
}
