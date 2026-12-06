import { cookies } from "next/headers";
import { signCookieToken, verifyCookieToken, hashSessionToken } from "./crypto";
import { getSessionContextByTokenHash, type SessionContext } from "@/lib/store/repository";
import { AccessDeniedError, assertPermission, type Permission } from "@/lib/domain/accounts";

export const SESSION_COOKIE_NAME = "fiscam_session";

/**
 * Récupère la session courante depuis le cookie signé `HttpOnly`.
 * Tolère les appels hors contexte requête Next.js (ex. tests unitaires Vitest).
 */
export async function getCurrentSession(): Promise<SessionContext | null> {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawCookie) return null;
    const rawToken = verifyCookieToken(rawCookie);
    if (!rawToken) return null;
    const tokenHash = hashSessionToken(rawToken);
    return await getSessionContextByTokenHash(tokenHash);
  } catch {
    return null;
  }
}

export async function setSessionCookie(rawToken: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, signCookieToken(rawToken), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 3600,
  });
}

export async function clearSessionCookie(): Promise<{ tokenHash: string | null }> {
  let tokenHash: string | null = null;
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (rawCookie) {
      const rawToken = verifyCookieToken(rawCookie);
      if (rawToken) tokenHash = hashSessionToken(rawToken);
    }
    cookieStore.delete(SESSION_COOKIE_NAME);
  } catch {
    // Hors contexte requête Next
  }
  return { tokenHash };
}

export async function getActiveTokenHash(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawCookie) return null;
    const rawToken = verifyCookieToken(rawCookie);
    return rawToken ? hashSessionToken(rawToken) : null;
  } catch {
    return null;
  }
}

/**
 * Résout le contexte commerçant actif : session authentifiée si présente,
 * sinon compte propriétaire de démonstration (`m1` / `u1`) lorsque le mode
 * démo est actif. Vérifie les permissions RBAC si une session existe ou si
 * `FISCAM_ADMIN_AUTH === "enforced"`.
 */
export async function resolveMerchantActionContext(
  requiredPermission: Permission,
): Promise<{
  actor: string;
  userId: string;
  merchantId: string;
  establishmentId?: string;
  isDemoFallback: boolean;
}> {
  const sessionCtx = await getCurrentSession();
  if (sessionCtx) {
    assertPermission(sessionCtx.effectiveRole, requiredPermission);
    return {
      actor: `${sessionCtx.user.fullName} (${sessionCtx.user.phone})`,
      userId: sessionCtx.user.id,
      merchantId: sessionCtx.merchant?.id ?? "m1",
      establishmentId: sessionCtx.session.activeEstablishmentId,
      isDemoFallback: false,
    };
  }

  if (process.env.FISCAM_ADMIN_AUTH === "enforced") {
    throw new AccessDeniedError(
      requiredPermission,
      "Authentification requise pour effectuer cette action.",
    );
  }

  return {
    actor: "Amadou Foka (démo)",
    userId: "u1",
    merchantId: "m1",
    establishmentId: "est-1",
    isDemoFallback: true,
  };
}
