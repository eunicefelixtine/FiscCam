# Lot SEUMEGNE Arielle — paiements, documents et rapports

> Périmètre MVP : BF-16 à BF-20, BF-24 à BF-26

## Fonctionnalités livrées

- BF-16 : enregistrement manuel d’un paiement lié à une obligation, montant entier XAF, date, mode, référence et preuve.
- BF-17 : preuve photo/PDF conservée dans le dossier local de démonstration sous forme de données locales.
- BF-18 : modification et annulation des paiements, avec journal d’audit actor/action/horodatage.
- BF-19 : historique filtrable par impôt, période, statut, référence ou libellé.
- BF-20 : tableau de bord avec total payé, reste à payer, prochaine échéance et nombre d’obligations en retard.
- BF-24 : coffre-fort documentaire avec type, nom, fichier, date d’émission et date d’expiration.
- BF-25 : alerte documentaire à 30 jours avant expiration.

## Modules ajoutés

- `/[locale]/paiements`
- `/[locale]/paiements/nouveau`
- `/[locale]/paiements/[id]`
- `/[locale]/documents`
- `lib/domain/payments.ts`
- `lib/client/payment-offline.ts`
- `app/actions/arielle.ts`
- `tests/payments.test.ts`

## Hors ligne

Un nouveau paiement peut être conservé dans le navigateur lorsque le réseau est indisponible. La synchronisation externe PostgreSQL/IndexedDB reste à finaliser lors de l’intégration finale.

## Modèle Prisma cible

Le contrat Prisma comprend désormais `Obligation`, les relations obligation/paiement et les métadonnées de preuve/document.

## Validation

- Tests Vitest : 63 passent.
- TypeScript strict : aucune erreur.
- Build Next.js : production compilée avec succès.

## Hors périmètre livré

BF-21, BF-22, BF-23, BF-26, BF-35, BF-36 et BF-37 nécessitent les intégrations graphiques, PDF/Excel, Mobile Money, rapprochement bancaire ou partage sécurisé prévues P2/P3.

## P2/P3 préparés et livrés en démonstration

- BF-21 : graphiques en barres par période et par impôt.
- BF-22 : interface isolée MTN MoMo / Orange Money, aucune intégration réelle ni débit.
- BF-23 : rapprochement démonstratif des relevés avec propositions de paiements.
- BF-26 : téléchargement du document lorsque disponible et export de la fiche par impression/PDF.
- BF-35 : rapports mensuels, trimestriels et annuels.
- BF-36 : export CSV compatible Excel et export PDF via impression.
- BF-37 : génération locale, expiration et révocation d’un lien de partage limité.

Les clés opérateurs, le stockage S3, la signature cryptographique des liens et les API bancaires restent des configurations d’environnement à brancher en production.
