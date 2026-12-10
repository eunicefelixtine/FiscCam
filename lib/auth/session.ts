import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { signCookieToken, verifyCookieToken, hashSessionToken } from "./crypto";
import { getSessionContextByTokenHash, type SessionContext } from "@/lib/store/repository";
import { AccessDeniedError, assertPermission, hasPermission, type Permission } from "@/lib/domain/accounts";
import type { Locale } from "@/lib/i18n/config";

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

/** Valide un paramètre `next` pour empêcher toute redirection ouverte. */
export function sanitizeNextPath(locale: Locale, next?: string | null): string | null {
  if (!next) return null;
  const trimmed = next.trim();
  if (!trimmed.startsWith(`/${locale}/`) || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return null;
  }
  return trimmed;
}

/**
 * Exige une session authentifiée sur une page serveur privée, sinon redirige vers `/[locale]/connexion`.
 */
export async function requirePageSession(
  locale: Locale,
  nextPath?: string,
): Promise<SessionContext> {
  const sessionCtx = await getCurrentSession();
  if (!sessionCtx) {
    const safeNext = sanitizeNextPath(locale, nextPath);
    const qs = safeNext ? `?next=${encodeURIComponent(safeNext)}` : "";
    redirect(`/${locale}/connexion${qs}`);
  }
  return sessionCtx;
}

/**
 * Exige une session authentifiée et vérifie la permission back-office sur les pages `/admin/*`.
 */
export async function checkAdminPageAccess(
  locale: Locale,
  permission: Permission,
  nextPath?: string,
): Promise<{ allowed: boolean; sessionCtx: SessionContext }> {
  const sessionCtx = await requirePageSession(locale, nextPath);
  return {
    allowed: hasPermission(sessionCtx.effectiveRole, permission),
    sessionCtx,
  };
}

/**
 * Exige une session authentifiée (tous rôles actifs) pour les Server Actions métier.
 */
export async function requireAuthenticatedSession(): Promise<SessionContext> {
  const sessionCtx = await getCurrentSession();
  if (!sessionCtx) {
    throw new AccessDeniedError(
      "obligations.read",
      "Connexion requise pour effectuer cette action.",
    );
  }
  return sessionCtx;
}

/**
 * Résout le contexte commerçant actif à partir de la session authentifiée et vérifie la permission RBAC.
 */
export async function resolveMerchantActionContext(
  requiredPermission: Permission,
): Promise<{
  actor: string;
  userId: string;
  merchantId: string;
  establishmentId?: string;
}> {
  const sessionCtx = await getCurrentSession();
  if (!sessionCtx) {
    throw new AccessDeniedError(
      requiredPermission,
      "Connexion requise pour effectuer cette action.",
    );
  }
  assertPermission(sessionCtx.effectiveRole, requiredPermission);
  if (!sessionCtx.merchant) {
    throw new AccessDeniedError(
      requiredPermission,
      "Aucun espace commerçant n'est associé à votre compte.",
    );
  }
  return {
    actor: `${sessionCtx.user.fullName} (${sessionCtx.user.phone})`,
    userId: sessionCtx.user.id,
    merchantId: sessionCtx.merchant.id,
    establishmentId: sessionCtx.session.activeEstablishmentId,
  };
}
