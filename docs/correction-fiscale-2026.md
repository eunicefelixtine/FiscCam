# Correction fiscale 2026 — IGS et régime du réel

> Date : 10 décembre 2026
> Objet : remise en conformité du moteur fiscal après la fusion des lots
> FOKAM Wilfried, SEUMEGNE Arielle et TSEFACK Klein.

## 1. Référence légale retenue

La source principale est la **loi n° 2024/020 du 23 décembre 2024 portant
fiscalité locale**, qui crée l'Impôt Général Synthétique (IGS) et remplace
l'impôt libératoire ainsi que le régime simplifié d'imposition.

- Barème officiel : **article C 40**, **10 classes**.
- Montants « principal » annuels : 20 000 / 30 000 / 40 000 / 50 000 /
  60 000 / 150 000 / 300 000 / 500 000 / 1 000 000 / 2 000 000 FCFA.
- Seuil IGS : **50 millions FCFA** de chiffre d'affaires, **30 millions FCFA**
  pour les professions libérales (LF 2026).
- **Centimes additionnels communaux (CAC)** : 10 % du principal.
- **Réduction CGA** : −50 % du principal pour les adhérents d'un Centre de
  Gestion Agréé (art. C 40 al. 2).
- L'IGS est **libératoire de la patente**.
- Paiement en **4 versements trimestriels** : 15 avril, 15 juillet,
  15 octobre et 15 janvier.
- Déclaration annuelle IGS : **15 avril**. DSF : **15 mars**.
- Au-delà du seuil, le contribuable relève du **régime du réel** :
  comptabilité complète, IS, TVA, acomptes mensuels et DSF.

Le régime `REEL_SIMPLIFIE` a été supprimé du modèle : seuls `IGS` et `REEL`
subsistent.

## 2. Corrections apportées

### Moteur fiscal

- `lib/data/rules.ts` : barème officiel à 10 classes, seuils, CAC, CGA,
  taux du réel, échéances et sources datées (versions 2025 archivée et
  2026 publiée).
- `lib/domain/tax.ts` : calcul du principal, de la réduction CGA et des CAC ;
  contrôle du seuil et signalement du régime du réel requis ; suppression du
  comparateur « IGS vs réel simplifié », juridiquement trompeur.
- `lib/domain/obligations.ts` : IGS en 4 versements trimestriels, DSF à partir
  de 10 millions FCFA, aucune patente générée pour l'IGS, acomptes d'IS du
  réel à 2,2 % du chiffre d'affaires.
- `lib/domain/types.ts` et `lib/validation.ts` : modèles et schémas alignés
  (régimes, champs CGA/CAC/seuils, échéances).

### Interface

- Simulateur : sélection IGS / réel, cases « adhérent CGA » et « profession
  libérale », affichage de la classe, du principal, de la réduction CGA et des
  CAC, alerte de dépassement de seuil.
- Éditeur de règles : champs CAC, réduction CGA, seuil des professions
  libérales, taux du réel et trois échéances (déclaration IGS, versement
  trimestriel, DSF).
- Profil, inscription, messagerie, calendrier et obligations : suppression de
  toutes les références au réel simplifié.
- Fiches fiscales et base de connaissances : contenu réécrit, y compris la
  fiche « réel simplifié » remplacée par « régime du réel ».

### Données et sécurité

- Migration défensive des bases locales existantes : `REEL_SIMPLIFIE` → `IGS`,
  anciens champs de règles → nouveaux champs, anciennes échéances → nouvelles.
- Unification des paiements : `ariellePayments` est la source de vérité,
  `db.payments` n'est plus qu'un miroir de supervision. Les paiements sont
  rattachés aux obligations générées et les soldes sont recalculés.
- `listObligations()` fusionne les obligations générées et les obligations
  historiques du lot Paiements, avec déduplication.
- Server Actions paiements/documents protégées par la session ; contrôle
  d'appartenance de l'obligation au commerçant ; suppression du repli
  silencieux `merchantId = "m1"` dans `resolveMerchantActionContext`.
- Pages paiements, documents, rapports et rapprochement protégées par session.

### Tests

- Barème officiel, seuils, CGA/CAC, échéances et régime requis.
- Génération des obligations IGS trimestrielles, DSF et régime réel.
- Unification des paiements, contrôle d'appartenance et migration.
- Suite complète : **97 tests**, `typecheck` et `build` au vert.

## 3. Points d'attention pour la production

1. **Valider les montants avec un expert-comptable** et la DGI avant toute
   mise en production : le barème est paramétrable dans le back-office.
2. Les sources secondaires divergent parfois (10 ou 12 classes) ; le texte
   officiel C 40 retenu ici comporte 10 classes.
3. Les obligations municipales (taxes communales, enseigne, hygiène) restent
   saisies manuellement : leurs barèmes relèvent des communes.
4. Le simulateur fournit une estimation indicative, jamais un avis
   d'imposition.
