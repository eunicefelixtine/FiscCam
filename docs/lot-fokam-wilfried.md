# Lot FOKAM Wilfried — comptes, obligations, échéances et communications

> Périmètre : **BF-01 à BF-15, BF-42 et BF-43** (P1, P2 et P3)
> Branche de travail : `feat/lot-fokam-wilfried` (dépôt `eunicefelixtine/FiscCam`)
> Statut : livré, testé, prêt pour l'intégration avec le lot Paiements (SEUMEGNE Arielle) et la clôture finale (NZEUTEM Eunice).

## 1. Ce qui est livré

| Besoin | Écran / module | Preuve |
| --- | --- | --- |
| BF-01 — Inscription/connexion par téléphone camerounais + OTP SMS | `/[locale]/connexion`, `/[locale]/inscription` | `requestOtpChallenge`, `verifyLoginOtpAndCreateSession`, `verifyRegisterOtpAndCreateSession`, `tests/accounts.test.ts` |
| BF-02 — Profil commerçant (raison sociale, NIU DGI validé, activité, ville, CDI) | `/[locale]/profil` | `niuSchema`, `updateMerchantProfile`, `tests/accounts.test.ts` |
| BF-03 — Choix du régime (`IGS`, `REEL_SIMPLIFIE`, `REEL`) | `/[locale]/profil` | `merchantProfileSchema`, génération liée dans `lib/domain/obligations.ts` |
| BF-04 — Modification du profil, déconnexion sécurisée, historisation | `/[locale]/profil`, header | `computeProfileDiff`, `ProfileChangeRecord`, `revokeSession` |
| BF-05 — Plusieurs établissements / points de vente | `/[locale]/profil` (onglet Établissements) | `createEstablishment`, `deleteEstablishment`, filtrage obligations |
| BF-06 — Multi-utilisateurs et rôles (`OWNER`, `ACCOUNTANT`, `CASHIER`, `ADMIN`) | `/[locale]/profil` (onglet Équipe), `lib/auth/actor.ts` | `ROLE_PERMISSIONS`, `assertPermission`, `tests/rbac.test.ts` |
| BF-07 — Génération des obligations annuelles selon le régime et les règles actives | `/[locale]/obligations` | `generateAnnualObligations`, `tests/obligations.test.ts` |
| BF-08 — Ajout manuel d'une obligation (ex. taxe communale) | `/[locale]/obligations` | `addManualObligation` |
| BF-09 — Gestion des 5 statuts (`upcoming`, `due`, `partially_paid`, `paid`, `overdue`) | `/[locale]/obligations`, `/obligations/[id]` | `recomputeObligationStatus`, `tests/obligations.test.ts` |
| BF-10 — Fiches simples des impôts FR/EN | `/[locale]/fiches`, `/[locale]/fiches/[slug]` | `lib/data/tax-sheets.ts` |
| BF-11 — Calendrier et liste des échéances filtrables par mois et impôt | `/[locale]/calendrier` | `CalendarView`, `filterObligations` |
| BF-12 — Rappels SMS/Push à J-7, J-3, J-1 sans doublon | `/[locale]/calendrier`, `POST /api/reminders/dispatch` | `computeDueReminderCandidates`, clé `dedupeKey`, `tests/reminders.test.ts` |
| BF-13 — Alerte le lendemain d'une échéance non soldée (`J+1`) | `/[locale]/calendrier`, boîte de notifications | `resolveTierForDays(-1)`, `tests/reminders.test.ts` |
| BF-14 — Rappels WhatsApp activables dans les préférences | `/[locale]/profil` (onglet Rappels) | `updateReminderPreferences`, `tests/reminders.test.ts` |
| BF-15 — Estimation des pénalités de retard affichée sur l'obligation | `/[locale]/obligations/[id]` | `computePenaltyEstimate` utilisant `TaxRuleSet.penalties` |
| BF-42 — Consultation et suspension de comptes avec audit | `/[locale]/admin/comptes` | `setAccountStatus`, révocation immédiate de session, `tests/admin-accounts-broadcast.test.ts` |
| BF-43 — Rédaction, ciblage et diffusion de messages | `/[locale]/admin/messages` | `createAndSendBroadcast`, `resolveBroadcastRecipients` |

## 2. Parcours de démonstration

1. **Connexion & inscription OTP séparées (`/[locale]/connexion` et `/[locale]/inscription`)** : en connexion, saisir un numéro déjà enregistré (ex. `+237 670 00 00 01`) ou utiliser les boutons de connexion rapide (`Propriétaire`, `Comptable`, `Caissier`, `Administrateur`). En inscription, saisir l'identité fiscale complète (NIU, activité, ville, CDI, régime) puis confirmer par OTP.
2. **Profil, NIU, multi-établissements & équipe (`/[locale]/profil`)** : modifier le régime ou le NIU (format `^[MP]\d{12}[A-Z]$`) et vérifier la ligne ajoutée dans l'historique d'audit ; créer un établissement secondaire ; inviter un collaborateur avec le rôle `ACCOUNTANT` ou `CASHIER` ; activer WhatsApp dans les préférences.
3. **Obligations & pénalités (`/[locale]/obligations`)** : observer les 5 statuts dans les données de démonstration, générer les obligations d'une année selon le régime, ajouter une taxe communale manuellement, puis ouvrir une obligation en retard pour consulter l'estimation indicative de pénalité (`BF-15`).
4. **Calendrier & moteur de rappels (`/[locale]/calendrier`)** : filtrer par mois/impôt/établissement, exécuter le moteur de rappels pour la date du jour (`J-7`, `J-3`, `J-1`, `J+1`), constater les notifications reçues puis relancer pour vérifier qu'aucun doublon n'est envoyé.
5. **Back-office admin (`/[locale]/admin/comptes` & `/[locale]/admin/messages`)** : suspendre un compte avec un motif (révoque immédiatement ses sessions et met à jour `/admin/supervision`), puis diffuser un message ciblé par ville ou par régime.

## 3. Fournisseurs & configuration (.env)

- `AUTH_SECRET` : clé HMAC-SHA256 utilisée pour signer les cookies de session `HttpOnly` (`fiscam_session`).
- `FISCAM_ADMIN_AUTH` : `"enforced"` par défaut — toute page commerçant ou `/admin/*`, toute Server Action et tout export admin exigent une session authentifiée valide (et le rôle `ADMIN` pour `/admin/*`).
- `SMS_PROVIDER` / `SMS_API_KEY` : si `SMS_API_KEY` est vide, les envois OTP, rappels et diffusions utilisent l'adaptateur sandbox local (`lib/notifications/providers.ts`).
- `WHATSAPP_API_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID` : configuration WhatsApp Business Cloud API pour `BF-14`.
- `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` : clés Web Push VAPID pour `BF-12` / `BF-13`.
- `CRON_SECRET` : jeton Bearer autorisant l'exécution planifiée de `POST /api/reminders/dispatch`.

## 4. Contrats d'intégration

### 4.1 Pour SEUMEGNE Arielle (lot Paiements `BF-16` à `BF-26`)
- Chaque paiement rattaché à une obligation doit renseigner `obligationId` (voir `SupervisionPayment` dans `lib/domain/supervision.ts` et `model Payment` dans `prisma/schema.prisma`).
- Réutiliser directement `recomputeObligationStatus(obligation, paidAmount, ruleSet, asOfDate)` depuis `lib/domain/obligations.ts` pour recalculer les soldes et statuts après création, modification ou annulation de paiement.

### 4.2 Pour NZEUTEM Eunice (intégration PostgreSQL & clôture)
- `prisma/schema.prisma` inclut tous les modèles cibles du lot (`Establishment`, `MerchantMembership`, `ProfileHistory`, `OtpChallenge`, `Session`, `ReminderPreference`, `Obligation`, `BroadcastMessage`, `UserNotification`).
- `lib/auth/actor.ts` expose `getSessionActor()` et `requireAdminSessionActor()`, déjà branchés sur `app/actions/admin-rules.ts` tout en conservant `getActor()` pour la compatibilité ascendante.
- Les comptes et rappels créés dans ce lot alimentent automatiquement `db.users` et `db.reminders` consommés par la supervision `BF-44`.

## 5. Limites assumées

1. **Adaptateurs externes en mode sandbox :** sans `SMS_API_KEY`, `VAPID_PRIVATE_KEY` ni `WHATSAPP_API_TOKEN`, les notifications sont tracées localement (et le code OTP est affiché dans un encart de test sur `/connexion`).
2. **Paiements en lecture seule :** la saisie et l'annulation des paiements relèvent du lot SEUMEGNE Arielle ; les paiements de démonstration sont seedés pour illustrer les 5 statuts et la fiche détail d'obligation.
3. **Persistance JSON locale :** comme le lot TSEFACK Klein, le dépôt `.data/fiscam.json` permet le développement et la CI sans PostgreSQL ; il sera remplacé par l'adaptateur Prisma lors de la clôture finale.
