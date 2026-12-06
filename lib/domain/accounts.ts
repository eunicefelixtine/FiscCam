import type { Locale, MerchantProfile, Role } from "./types";

/**
 * Domaine comptes, profils, NIU et matrice de droits RBAC (BF-01 à BF-06, BF-42).
 */

export type Permission =
  | "profile.read"
  | "profile.write"
  | "regime.write"
  | "establishments.read"
  | "establishments.write"
  | "team.read"
  | "team.write"
  | "obligations.read"
  | "obligations.write"
  | "reminders.write"
  | "admin.rules"
  | "admin.users"
  | "admin.broadcasts"
  | "admin.supervision";

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  OWNER: [
    "profile.read",
    "profile.write",
    "regime.write",
    "establishments.read",
    "establishments.write",
    "team.read",
    "team.write",
    "obligations.read",
    "obligations.write",
    "reminders.write",
  ],
  ACCOUNTANT: [
    "profile.read",
    "establishments.read",
    "team.read",
    "obligations.read",
    "obligations.write",
    "reminders.write",
  ],
  CASHIER: [
    "profile.read",
    "establishments.read",
    "obligations.read",
  ],
  ADMIN: [
    "profile.read",
    "establishments.read",
    "team.read",
    "obligations.read",
    "admin.rules",
    "admin.users",
    "admin.broadcasts",
    "admin.supervision",
  ],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export class AccessDeniedError extends Error {
  constructor(
    readonly permission: Permission,
    message = "Accès refusé pour votre rôle.",
  ) {
    super(message);
    this.name = "AccessDeniedError";
  }
}

export function assertPermission(role: Role, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new AccessDeniedError(permission);
  }
}

export function getRoleLabel(locale: Locale, role: Role): string {
  const labels: Record<Role, { fr: string; en: string }> = {
    OWNER: { fr: "Propriétaire", en: "Owner" },
    ACCOUNTANT: { fr: "Comptable", en: "Accountant" },
    CASHIER: { fr: "Caissier", en: "Cashier" },
    ADMIN: { fr: "Administrateur", en: "Administrator" },
  };
  return labels[role][locale];
}

export function isValidCameroonPhone(phone: string): boolean {
  return /^\+237 6[256789]\d \d{2} \d{2} \d{2}$/.test(phone);
}

export function isValidNiu(niu: string): boolean {
  return /^[MP]\d{12}[A-Z]$/.test(niu);
}

/**
 * Calcule le diff champ par champ d'un profil commerçant pour l'audit (BF-04).
 */
export function computeProfileDiff(
  before: Pick<
    MerchantProfile,
    "name" | "niu" | "activity" | "city" | "taxOffice" | "regime" | "estimatedAnnualTurnover"
  >,
  after: Pick<
    MerchantProfile,
    "name" | "niu" | "activity" | "city" | "taxOffice" | "regime" | "estimatedAnnualTurnover"
  >,
): Record<string, { before: string | null; after: string | null }> {
  const keys = [
    "name",
    "niu",
    "activity",
    "city",
    "taxOffice",
    "regime",
    "estimatedAnnualTurnover",
  ] as const;

  const changed: Record<string, { before: string | null; after: string | null }> = {};
  for (const key of keys) {
    const prev = before[key] !== undefined ? String(before[key]) : null;
    const next = after[key] !== undefined ? String(after[key]) : null;
    if (prev !== next) {
      changed[key] = { before: prev, after: next };
    }
  }
  return changed;
}
