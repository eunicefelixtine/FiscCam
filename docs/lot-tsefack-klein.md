# Lot TSEFACK Klein — calcul fiscal, opérations, accompagnement, administration

> Périmètre : **BF-27 à BF-34, BF-38 à BF-41 et BF-44**
> Branche de travail : `main` (dépôt `eunicefelixtine/FiscCam`)
> Statut : livré, testé (58 tests unitaires et d'intégration), prêt pour l'intégration finale.

## 1. Ce qui est livré

| Besoin | Écran / module | Preuve |
| --- | --- | --- |
| BF-27 — estimation depuis le CA et le régime, taux paramétrés, date de référence | `/[locale]/simulateur` | `lib/domain/tax.ts`, `tests/tax.test.ts` |
| BF-28 — mention « estimation non officielle » obligatoire | Simulateur, déclaration, factures, guides | `components/ui.tsx` (`Disclaimer`), alertes conditionnelles |
| BF-29 — préparation de déclaration avec préremplissage | `/[locale]/declaration` | `periodTotals` + `estimateTax`, `tests/operations.test.ts` |
| BF-30 — comparaison de deux régimes | Simulateur (bloc comparaison IGS / réel simplifié) | `compareRegimes`, `tests/tax.test.ts` |
| BF-31 — ventes/dépenses hors ligne puis synchronisation | `/[locale]/operations` + file locale IndexedDB-like (`localStorage`) | `lib/client/offline-queue.ts`, `syncOfflineBatch`, `tests/repository.test.ts` |
| BF-32 — catégories, dépenses déductibles, totaux par période | `/[locale]/operations` | `OPERATION_CATEGORIES`, `periodTotals` |
| BF-33 — factures/reçus, TVA automatique, export PDF | `/[locale]/factures`, `/[locale]/factures/nouvelle`, `/[locale]/factures/[id]` | `computeInvoiceTotals`, impression PDF navigateur |
| BF-34 — scan OCR et préremplissage | `/[locale]/scan` | `parseInvoiceText`, `tests/ocr.test.ts` (moteur OCR non branché, voir §6) |
| BF-38 — FAQ et guides pas à pas | `/[locale]/aide`, `/[locale]/aide/[slug]` | `lib/data/knowledge.ts` |
| BF-39 — assistant conversationnel sur base validée | `/[locale]/assistant` | `lib/domain/assistant.ts`, `tests/assistant.test.ts` |
| BF-40 — annuaire des centres par ville | `/[locale]/annuaire` | `TAX_CENTERS` |
| BF-41 — administration versionnée des régimes, taux, seuils, échéances | `/[locale]/admin/regles`, `.../nouvelle`, `.../[id]` | `createRuleSetVersion`, `publishRuleSet`, `updateRuleSet`, journal d'audit |
| BF-44 — statistiques et tableau de supervision | `/[locale]/admin/supervision`, `/api/admin/supervision/export` | `computeSupervisionMetrics`, `tests/supervision.test.ts` |

Exigences transversales couvertes par ce lot : états vides, états d'erreur,
états de chargement, validations de formulaire, responsive mobile-first,
français/anglais, accessibilité (labels, `aria-*`, navigation clavier, contrastes),
séparation stricte entre estimation indicative et montant officiel.

## 2. Parcours de démonstration

1. **Simulateur** : chiffre d'affaires `12 000 000` → IGS estimé à `250 000 FCFA`
   (tranche 5–10 M) et comparaison avec le réel simplifié. Le bandeau
   « estimation non officielle » et l'avertissement « barème provisoire »
   restent visibles tant que la version de règles est au statut brouillon.
2. **Ventes & dépenses** : ajouter une vente, puis une dépense.
   Passer le navigateur hors ligne (`DevTools → Network → Offline`) et saisir
   une nouvelle opération : elle part dans la file locale. Revenir en ligne et
   cliquer « Synchroniser maintenant » : le lot est envoyé, les doublons sont
   ignorés grâce au `clientId`.
3. **Déclaration** : la période par défaut reprend l'année en cours et préremplit
   CA, charges déductibles et résultat.
4. **Facture** : créer une facture avec deux lignes, vérifier la TVA à 19,25 %,
   ouvrir la fiche puis « Imprimer / PDF ».
5. **Scan** : coller le texte d'exemple, analyser, vérifier les champs proposés
   et enregistrer la dépense.
6. **Assistant** : poser « Quel taux de TVA appliquer ? » → réponse sourcée.
   Poser une question hors base → l'assistant refuse de répondre.
7. **Back-office** : créer une version de règles, la modifier, la publier.
   L'ancienne version publiée de la même année est archivée automatiquement et
   chaque action est journalisée.

## 3. Architecture du code

```
app/
  [locale]/                  pages bilingues (fr, en)
    simulateur/              BF-27, BF-28, BF-30
    declaration/             BF-29
    operations/              BF-31, BF-32
    factures/                BF-33 (liste, création, fiche imprimable)
    scan/                    BF-34
    aide/                    BF-38 (FAQ + guides)
    assistant/               BF-39
    annuaire/                BF-40
    admin/regles/            BF-41
    admin/supervision/       BF-44
  actions/                   Server Actions (opérations, admin, assistant)
  api/admin/supervision/export/  export CSV
components/                  UI, formulaires clients, coquille applicative
lib/
  domain/                    logique pure et testable (aucune I/O)
  data/                      règles de démonstration, base de connaissances, annuaire
  store/repository.ts        dépôt de persistance (JSON local aujourd'hui)
  validation.ts              schémas Zod partagés
  i18n/                      dictionnaires fr/en
prisma/schema.prisma         modèle cible PostgreSQL (contrat d'intégration)
tests/                       58 tests Vitest
```

Principes respectés :

- **Domaine pur** : calculs, arrondis XAF, TVA, déductibilité, recherche dans la
  base de connaissances et agrégats de supervision sont des fonctions pures,
  testables sans navigateur ni base.
- **Validation partagée** : les Server Actions valident toute entrée avec Zod,
  y compris les lots hors ligne rejoués.
- **Séparation estimation / officiel** : `TaxEstimate` transporte toujours
  `ruleStatus`, `source`, `sourceDate`, `version`. L'UI ne peut pas afficher un
  montant sans afficher ces métadonnées.
- **Écritures sérialisées** : le dépôt local sérialise les mutations pour éviter
  les corruptions de fichier en développement.

## 4. Lancer le projet

```bash
npm install
cp .env.example .env.local   # facultatif : aucune variable n'est obligatoire pour ce lot
npm run dev                  # http://localhost:3000/fr
```

Autres commandes :

```bash
npm run test        # 58 tests Vitest
npm run typecheck   # TypeScript strict
npm run build       # build Next.js
```

La base locale est créée automatiquement dans `.data/fiscam.json` (ignorée par
Git). Supprimer ce fichier réinitialise les données de démonstration.

## 5. Contrat d'intégration (pour NZEUTEM Eunice)

### 5.1 Persistance

`lib/store/repository.ts` expose l'interface utilisée par les Server Actions :

- `listRuleSets`, `getRuleSet`, `getActiveRuleSet`, `listAvailableYears`
- `createRuleSetVersion`, `updateRuleSet`, `publishRuleSet`, `archiveRuleSet`, `listAuditLogs`
- `listOperations`, `addSale`, `addExpense`, `syncOfflineBatch`
- `listInvoices`, `getInvoice`, `createInvoice`
- `getSupervisionMetrics`

`prisma/schema.prisma` fournit la cible PostgreSQL. L'intégration consiste à
écrire un adaptateur Prisma exposant ces mêmes fonctions puis à basculer les
imports des Server Actions. Aucune page ne parle directement au stockage.

Points d'attention :

- `Merchant` devra être alimenté par le profil du lot Comptes.
- `Sale` / `Expense` devront porter `merchantId` (aujourd'hui mono-commerçant de démonstration).
- `Payment` et `Reminder` sont des référentiels de lecture pour BF-44 : les lots
  Paiements et Rappels doivent les alimenter.
- Les montants restent des entiers XAF (`Int`), jamais des flottants.

### 5.2 Authentification administrateur

`lib/auth/actor.ts` journalise `FISCAM_ADMIN_ACTOR`. Le contrôle de rôle
(`role === "ADMIN"`) relève de BF-06 / Auth.js (lot Comptes). L'interface affiche
explicitement le mode démonstration. À l'intégration :

1. remplacer `getActor()` par la session serveur ;
2. vérifier le rôle dans chaque Server Action `app/actions/admin-rules.ts` ;
3. passer `FISCAM_ADMIN_AUTH=enforced` pour masquer l'avertissement.

### 5.3 Traductions

Les dictionnaires sont typés : `lib/i18n/dictionaries.ts` déclare `en: Dictionary`
à partir de `fr`. Toute clé ajoutée côté français doit exister en anglais, sinon
`npm run typecheck` échoue. Ce choix remplace `next-intl` pour ce lot (aucune
dépendance de routage supplémentaire) ; la migration vers `next-intl` ne touche
que la couche `getDictionary`.

### 5.4 OCR

`lib/domain/ocr.ts` analyse un texte déjà extrait (déterministe, testé).
L'intégration Tesseract.js ou d'un service externe doit produire ce texte à
partir du fichier puis appeler `parseInvoiceText`. Aucune donnée n'est envoyée à
un tiers aujourd'hui.

## 6. Limites assumées et points à valider

1. **Barèmes provisoires.** Les montants IGS, le taux du réel simplifié, la
   cotisation minimale et les échéances sont des paramètres de démonstration au
   statut `draft`. Ils ne doivent pas être publiés sans validation par un
   responsable fiscal sur les textes en vigueur. L'application bloque la
   modification d'une version publiée et trace chaque publication.
2. **Annuaire indicatif.** Les coordonnées des centres sont des exemples ; elles
   doivent être vérifiées auprès de la DGI avant mise en production.
3. **Base de connaissances.** Dix fiches validées couvrent NIU, IGS, régimes,
   déclaration, paiement, documents, TVA, contrôle, facture et mode hors ligne.
   Les fiches non validées sont exclues par construction.
4. **Persistance locale.** Le dépôt JSON est un choix de livraison pour permettre
   les tests et la démonstration sans PostgreSQL. Il n'est pas destiné à la
   production (mono-instance, pas de concurrence multi-écritures).
5. **Pas de paiement ni d'obligations dans ce lot.** Les écrans BF-16 à BF-26 et
   BF-01 à BF-15 restent la responsabilité des autres lots ; les référentiels de
   supervision permettent d'afficher leurs agrégats dès qu'ils sont branchés.

## 7. Critères d'acceptation vérifiés

- [x] Tous les calculs utilisent un jeu de règles versionné, avec source et date de référence visibles.
- [x] Chaque résultat d'estimation affiche « estimation non officielle ».
- [x] Un taux non publié est signalé comme provisoire ; une version publiée ne peut plus être éditée.
- [x] Les publications et archivages sont journalisés (acteur, action, horodatage).
- [x] Une saisie hors ligne est conservée localement puis synchronisée ; un rejeu ne crée pas de doublon.
- [x] Les dépenses non déductibles (amendes, frais personnels) sont exclues du résultat.
- [x] Les factures appliquent la TVA paramétrée, arrondie au franc, et sont imprimables en PDF.
- [x] L'assistant ne répond qu'à partir de fiches validées et cite ses sources.
- [x] Le tableau de supervision agrège utilisateurs, paiements et rappels et s'exporte en CSV.
- [x] L'interface est disponible en français et en anglais, responsive, avec états vides et erreurs.
- [x] `npm run test`, `npm run typecheck` et `npm run build` passent.
