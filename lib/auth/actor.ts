/**
 * Identité d'acteur pour la journalisation d'audit.
 *
 * L'authentification et les rôles (BF-06, Auth.js) appartiennent au lot
 * Comptes de FOKAM Wilfried. En attendant l'intégration, le back-office
 * fonctionne en mode démonstration : l'acteur est configurable par
 * `FISCAM_ADMIN_ACTOR` et l'interface affiche un avertissement.
 *
 * À l'intégration, remplacer `getActor` par la session serveur et vérifier
 * `role === "admin"` avant toute action de publication.
 */
export function getActor(): string {
  return process.env.FISCAM_ADMIN_ACTOR?.trim() || "admin@fiscam.cm (démo)";
}

export function isAdminRoleEnforced(): boolean {
  return process.env.FISCAM_ADMIN_AUTH === "enforced";
}
