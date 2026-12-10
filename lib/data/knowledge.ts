import type { Guide, KnowledgeEntry, TaxCenter } from "@/lib/domain/types";

/**
 * Base de connaissances validée pour l'assistant (BF-39) et les guides (BF-38).
 * Chaque fiche est en français et en anglais et cite sa source. Les fiches
 * `validated: false` sont conservées en brouillon et ne sont jamais servies.
 */
export const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: "kb-niu",
    category: "compte",
    questionFr: "Qu'est-ce que le NIU et où le trouver ?",
    questionEn: "What is the NIU and where can I find it?",
    answerFr:
      "Le NIU (Numéro d'Identifiant Unique) est le numéro fiscal unique attribué à chaque contribuable par l'administration fiscale camerounaise. Il figure sur votre attestation de NIU, vos quittances de paiement et votre carte de contribuable. FiscCam le saisit dans votre profil et le valide avant enregistrement.",
    answerEn:
      "The NIU (Unique Identification Number) is the single tax number issued to each taxpayer by the Cameroonian tax administration. It appears on your NIU certificate, payment receipts and taxpayer card. FiscCam stores it in your profile and validates it before saving.",
    keywords: ["niu", "numéro", "identifiant", "fiscal", "contribuable", "taxpayer", "number"],
    sources: ["DGI — identification du contribuable", "BF-02"],
    validated: true,
  },
  {
    id: "kb-igs",
    category: "declaration",
    questionFr: "Qui paie l'IGS et comment est-il calculé ?",
    questionEn: "Who pays the IGS and how is it calculated?",
    answerFr:
      "L'Impôt Général Synthétique (IGS) concerne les commerçants, artisans et prestataires dont le chiffre d'affaires annuel est inférieur à 50 millions FCFA (30 millions pour les professions libérales). Il est calculé selon le barème officiel à 10 classes de l'article C 40 de la loi n° 2024/020 : un montant principal fixe par classe, diminué de 50 % pour les adhérents d'un CGA, puis augmenté de 10 % de centimes additionnels communaux. FiscCam affiche toujours la version du barème et sa date de référence.",
    answerEn:
      "The General Synthetic Tax (IGS) applies to traders, artisans and service providers with annual turnover below XAF 50 million (XAF 30 million for liberal professions). It uses the official 10-class scale in section C 40 of Law 2024/020: a fixed principal amount per class, reduced by 50% for CGA members, then increased by 10% local additional centimes. FiscCam always shows the scale version and reference date.",
    keywords: ["igs", "impôt général synthétique", "barème", "tranche", "turnover", "chiffre d'affaires"],
    sources: ["Loi n° 2024/020 du 23 décembre 2024, art. C 40", "Fiche fiscale IGS"],
    validated: true,
  },
  {
    id: "kb-regime",
    category: "compte",
    questionFr: "Comment choisir entre l'IGS et le régime du réel ?",
    questionEn: "How do I choose between IGS and the actual regime?",
    answerFr:
      "Le régime dépend du chiffre d'affaires annuel. En dessous de 50 millions FCFA (30 millions pour les professions libérales), vous relevez de l'IGS ; au-delà, vous basculez au régime du réel, qui exige une comptabilité complète et une Déclaration Statistique et Fiscale (DSF). Depuis la loi n° 2024/020, le régime du réel simplifié n'existe plus. FiscCam estime l'IGS et signale le seuil, mais la décision finale relève de votre centre des impôts.",
    answerEn:
      "The regime depends on annual turnover. Below XAF 50 million (XAF 30 million for liberal professions) you fall under IGS; above it, you move to the actual regime, which requires full accounting and an annual statistical and tax return (DSF). Since Law 2024/020, the simplified actual regime no longer exists. FiscCam estimates IGS and flags the threshold, but your tax office makes the final decision.",
    keywords: ["régime", "regime", "igs", "réel", "seuil", "choisir", "threshold", "dsf"],
    sources: ["Loi n° 2024/020, art. C 39-C 44", "CGI 2026", "BF-03", "BF-30"],
    validated: true,
  },
  {
    id: "kb-declaration",
    category: "declaration",
    questionFr: "Comment préparer ma déclaration avec FiscCam ?",
    questionEn: "How do I prepare my return with FiscCam?",
    answerFr:
      "FiscCam prépare un brouillon de déclaration à partir des ventes et dépenses saisies sur la période. Le récapitulatif affiche le chiffre d'affaires, les charges déductibles et le résultat, que vous pouvez reporter sur le formulaire officiel. Ce brouillon doit être vérifié et déposé auprès de votre centre des impôts : il ne remplace pas la déclaration officielle.",
    answerEn:
      "FiscCam prepares a draft return from the sales and expenses recorded for the period. The summary shows turnover, deductible expenses and the result, which you can copy onto the official form. This draft must be checked and filed with your tax office: it does not replace the official return.",
    keywords: ["déclaration", "declaration", "préparer", "report", "draft", "brouillon", "formulaire"],
    sources: ["DGI — obligations déclaratives", "BF-29"],
    validated: true,
  },
  {
    id: "kb-paiement",
    category: "paiement",
    questionFr: "Quels moyens de paiement puis-je enregistrer ?",
    questionEn: "Which payment methods can I record?",
    answerFr:
      "FiscCam enregistre les paiements effectués par les canaux officiels : espèces au guichet, virement ou dépôt bancaire, et Mobile Money (MTN MoMo, Orange Money). Le MVP ne réalise pas le paiement : il conserve la référence, le montant et la preuve (photo ou PDF) et recalcule le solde de l'obligation.",
    answerEn:
      "FiscCam records payments made through official channels: cash at the counter, bank transfer or deposit, and Mobile Money (MTN MoMo, Orange Money). The MVP does not execute the payment: it keeps the reference, amount and proof (photo or PDF) and recalculates the obligation balance.",
    keywords: ["paiement", "payment", "mobile money", "momo", "orange", "banque", "espèces", "preuve"],
    sources: ["BF-16", "BF-17"],
    validated: true,
  },
  {
    id: "kb-documents",
    category: "documents",
    questionFr: "Quels documents dois-je conserver ?",
    questionEn: "Which documents should I keep?",
    answerFr:
      "Conservez les attestations (NIU, CGA), la patente, les déclarations déposées et les quittances de paiement. FiscCam les classe par type et date, et vous alerte 30 jours avant l'expiration d'un document. Un justificatif manquant est la première cause de pénalité lors d'un contrôle.",
    answerEn:
      "Keep certificates (NIU, CGA), the business licence (patente), filed returns and payment receipts. FiscCam classifies them by type and date and warns you 30 days before a document expires. A missing supporting document is the first cause of penalties during an audit.",
    keywords: ["documents", "attestation", "patente", "quittance", "justificatif", "expiration", "contrôle"],
    sources: ["BF-24", "BF-25"],
    validated: true,
  },
  {
    id: "kb-tva",
    category: "declaration",
    questionFr: "Quel taux de TVA appliquer sur mes factures ?",
    questionEn: "Which VAT rate should I apply on my invoices?",
    answerFr:
      "Le taux de droit commun de la TVA camerounaise est de 19,25 % (17,5 % d'impôt plus 10 % de centimes additionnels communaux). Certaines opérations sont exonérées ou soumises à un taux réduit : vérifiez votre cas. Le taux utilisé par FiscCam provient du jeu de règles versionné et reste modifiable par l'administrateur.",
    answerEn:
      "The standard Cameroonian VAT rate is 19.25% (17.5% tax plus 10% local council surcharge). Some transactions are exempt or subject to a reduced rate: check your case. The rate used by FiscCam comes from the versioned ruleset and can be changed by the administrator.",
    keywords: ["tva", "vat", "taux", "19,25", "facture", "invoice", "exonération"],
    sources: ["CGI — TVA", "BF-33"],
    validated: true,
  },
  {
    id: "kb-controle",
    category: "controle",
    questionFr: "Que faire en cas de contrôle fiscal ?",
    questionEn: "What should I do during a tax audit?",
    answerFr:
      "Présentez votre NIU, vos déclarations, vos quittances et vos justificatifs d'achat. FiscCam regroupe ces pièces dans le coffre-fort documentaire et permet de filtrer l'historique des paiements. En cas de doute, faites-vous accompagner par votre centre de gestion agréé (CGA) ou un comptable.",
    answerEn:
      "Present your NIU, returns, receipts and purchase documents. FiscCam groups these in the document vault and lets you filter payment history. If in doubt, seek support from your approved management centre (CGA) or an accountant.",
    keywords: ["contrôle", "audit", "vérification", "pièces", "cga", "comptable"],
    sources: ["DGI — procédure de contrôle", "BF-24"],
    validated: true,
  },
  {
    id: "kb-facture",
    category: "documents",
    questionFr: "Quelles mentions doit contenir une facture ?",
    questionEn: "What must an invoice contain?",
    answerFr:
      "Une facture doit identifier le vendeur (nom, NIU, adresse), le client, la date et le numéro de la pièce, le détail des biens ou services, les montants hors taxe, le taux et le montant de TVA, et le total toutes taxes comprises. FiscCam génère ces mentions automatiquement, y compris l'export PDF.",
    answerEn:
      "An invoice must identify the seller (name, NIU, address), the customer, the date and document number, the goods or services, the amounts excluding tax, the VAT rate and amount, and the total including tax. FiscCam generates these details automatically, including the PDF export.",
    keywords: ["facture", "invoice", "mentions", "tva", "numéro", "reçu", "receipt"],
    sources: ["CGI — facturation", "BF-33"],
    validated: true,
  },
  {
    id: "kb-offline",
    category: "compte",
    questionFr: "Puis-je utiliser FiscCam sans connexion ?",
    questionEn: "Can I use FiscCam offline?",
    answerFr:
      "Oui. Vous pouvez consulter votre historique et enregistrer une vente ou une dépense hors connexion. Les saisies sont conservées sur l'appareil puis synchronisées au retour du réseau. En cas de doublon, FiscCam ignore la deuxième écriture grâce à un identifiant client unique.",
    answerEn:
      "Yes. You can consult your history and record a sale or expense offline. Entries are kept on the device and synchronised when the network returns. In case of duplicates, FiscCam ignores the second entry thanks to a unique client identifier.",
    keywords: ["hors ligne", "offline", "synchronisation", "sync", "réseau", "connexion"],
    sources: ["BF-31", "Exigences transversales — hors ligne"],
    validated: true,
  },
];

export const GUIDES: Guide[] = [
  {
    slug: "obtenir-niu",
    titleFr: "Obtenir ou retrouver son NIU",
    titleEn: "Get or recover your NIU",
    summaryFr: "Le NIU est obligatoire pour déclarer et payer. Voici les étapes pratiques.",
    summaryEn: "The NIU is required to file and pay. Here are the practical steps.",
    steps: [
      {
        fr: "Rassembler la pièce d'identité, le registre de commerce et le justificatif d'adresse de l'établissement.",
        en: "Gather your ID document, trade register and proof of address for the business.",
      },
      {
        fr: "Se rendre au centre des impôts de rattachement ou au CGA pour déposer la demande d'immatriculation.",
        en: "Go to your tax office or CGA to file the registration request.",
      },
      {
        fr: "Conserver l'attestation de NIU et la photographier dans le coffre-fort documentaire de FiscCam.",
        en: "Keep the NIU certificate and photograph it into the FiscCam document vault.",
      },
      {
        fr: "Saisir le NIU dans le profil FiscCam : il est vérifié avant enregistrement.",
        en: "Enter the NIU in your FiscCam profile: it is checked before saving.",
      },
    ],
    sources: ["DGI — immatriculation", "BF-02", "BF-24"],
  },
  {
    slug: "declarer-igs",
    titleFr: "Préparer et déposer une déclaration IGS",
    titleEn: "Prepare and file an IGS return",
    summaryFr: "Du chiffre d'affaires aux pièces à déposer, étape par étape.",
    summaryEn: "From turnover to the documents to file, step by step.",
    steps: [
      {
        fr: "Saisir les ventes de l'année dans FiscCam (ou synchroniser les saisies hors ligne).",
        en: "Record the year's sales in FiscCam (or synchronise offline entries).",
      },
      {
        fr: "Vérifier la période et le chiffre d'affaires dans l'écran Déclaration.",
        en: "Check the period and turnover on the Return screen.",
      },
      {
        fr: "Reporter le chiffre d'affaires et l'impôt estimé sur le formulaire officiel de la DGI.",
        en: "Copy the turnover and estimated tax onto the official DGI form.",
      },
      {
        fr: "Payer au guichet, par banque ou Mobile Money, puis enregistrer le paiement et sa preuve dans FiscCam.",
        en: "Pay at the counter, by bank or Mobile Money, then record the payment and its proof in FiscCam.",
      },
      {
        fr: "Classer la quittance dans le coffre-fort et vérifier que l'obligation passe au statut « payé ».",
        en: "File the receipt in the vault and check that the obligation moves to “paid”.",
      },
    ],
    sources: ["Loi n° 2024/020, art. C 40-C 42", "DGI — déclaration IGS", "BF-29", "BF-16", "BF-24"],
  },
  {
    slug: "patente",
    titleFr: "Comprendre et renouveler la patente",
    titleEn: "Understand and renew the business licence",
    summaryFr: "La patente est annuelle : anticipez son renouvellement et conservez la quittance.",
    summaryEn: "The patente is annual: anticipate renewal and keep the receipt.",
    steps: [
      {
        fr: "Vérifier la date d'expiration de la patente en cours dans le coffre-fort documentaire.",
        en: "Check the expiry date of the current licence in the document vault.",
      },
      {
        fr: "Calculer le montant dû selon l'activité et la classe de la localité auprès du centre des impôts.",
        en: "Calculate the amount due by activity and locality class with the tax office.",
      },
      {
        fr: "Payer et enregistrer la quittance ; FiscCam alerte 30 jours avant l'expiration.",
        en: "Pay and record the receipt; FiscCam warns 30 days before expiry.",
      },
    ],
    sources: ["CGI — patente", "BF-25"],
  },
];

/**
 * Annuaire indicatif (BF-40). Les coordonnées sont des exemples de
 * démonstration : elles doivent être vérifiées auprès de la DGI avant mise en
 * production. L'interface affiche cet avertissement.
 */
export const TAX_CENTERS: TaxCenter[] = [
  {
    id: "cdi-douala-bonanjo",
    name: "Centre des impôts de Douala Bonanjo",
    city: "Douala",
    type: "centre_des_impots",
    phone: "+237 233 42 00 00",
    address: "Rue Joss, Bonanjo, Douala",
    hoursFr: "Lun–Ven, 7 h 30 – 15 h 30",
    hoursEn: "Mon–Fri, 7:30 am – 3:30 pm",
  },
  {
    id: "cdi-douala-deido",
    name: "Centre des impôts de Douala Deido",
    city: "Douala",
    type: "centre_des_impots",
    phone: "+237 233 41 00 00",
    address: "Carrefour Deido, Douala",
    hoursFr: "Lun–Ven, 7 h 30 – 15 h 30",
    hoursEn: "Mon–Fri, 7:30 am – 3:30 pm",
  },
  {
    id: "cga-douala",
    name: "CGA du Littoral",
    city: "Douala",
    type: "cga",
    phone: "+237 233 43 00 00",
    address: "Akwa, Douala",
    hoursFr: "Lun–Ven, 8 h – 16 h",
    hoursEn: "Mon–Fri, 8 am – 4 pm",
  },
  {
    id: "cdi-yaounde-mvog-ada",
    name: "Centre des impôts de Yaoundé Mvog-Ada",
    city: "Yaoundé",
    type: "centre_des_impots",
    phone: "+237 222 20 00 00",
    address: "Mvog-Ada, Yaoundé",
    hoursFr: "Lun–Ven, 7 h 30 – 15 h 30",
    hoursEn: "Mon–Fri, 7:30 am – 3:30 pm",
  },
  {
    id: "cga-centre",
    name: "CGA du Centre",
    city: "Yaoundé",
    type: "cga",
    phone: "+237 222 21 00 00",
    address: "Quartier Bastos, Yaoundé",
    hoursFr: "Lun–Ven, 8 h – 16 h",
    hoursEn: "Mon–Fri, 8 am – 4 pm",
  },
  {
    id: "cdi-bafoussam",
    name: "Centre des impôts de Bafoussam",
    city: "Bafoussam",
    type: "centre_des_impots",
    phone: "+237 233 44 00 00",
    address: "Centre administratif, Bafoussam",
    hoursFr: "Lun–Ven, 7 h 30 – 15 h 30",
    hoursEn: "Mon–Fri, 7:30 am – 3:30 pm",
  },
  {
    id: "cdi-bamenda",
    name: "Centre des impôts de Bamenda",
    city: "Bamenda",
    type: "centre_des_impots",
    phone: "+237 233 36 00 00",
    address: "Commercial Avenue, Bamenda",
    hoursFr: "Mon–Fri, 7:30 am – 3:30 pm",
    hoursEn: "Mon–Fri, 7:30 am – 3:30 pm",
  },
  {
    id: "cdi-garoua",
    name: "Centre des impôts de Garoua",
    city: "Garoua",
    type: "centre_des_impots",
    phone: "+237 222 27 00 00",
    address: "Quartier administratif, Garoua",
    hoursFr: "Lun–Ven, 7 h 30 – 15 h 30",
    hoursEn: "Mon–Fri, 7:30 am – 3:30 pm",
  },
  {
    id: "cdi-buea",
    name: "Centre des impôts de Buea",
    city: "Buea",
    type: "centre_des_impots",
    phone: "+237 233 32 00 00",
    address: "Molyko, Buea",
    hoursFr: "Mon–Fri, 7:30 am – 3:30 pm",
    hoursEn: "Mon–Fri, 7:30 am – 3:30 pm",
  },
  {
    id: "cdi-kribi",
    name: "Centre des impôts de Kribi",
    city: "Kribi",
    type: "centre_des_impots",
    phone: "+237 233 46 00 00",
    address: "Centre-ville, Kribi",
    hoursFr: "Lun–Ven, 7 h 30 – 15 h 30",
    hoursEn: "Mon–Fri, 7:30 am – 3:30 pm",
  },
  {
    id: "cdi-bertoua",
    name: "Centre des impôts de Bertoua",
    city: "Bertoua",
    type: "centre_des_impots",
    phone: "+237 222 24 00 00",
    address: "Quartier administratif, Bertoua",
    hoursFr: "Lun–Ven, 7 h 30 – 15 h 30",
    hoursEn: "Mon–Fri, 7:30 am – 3:30 pm",
  },
  {
    id: "cdi-maroua",
    name: "Centre des impôts de Maroua",
    city: "Maroua",
    type: "centre_des_impots",
    phone: "+237 222 29 00 00",
    address: "Centre administratif, Maroua",
    hoursFr: "Lun–Ven, 7 h 30 – 15 h 30",
    hoursEn: "Mon–Fri, 7:30 am – 3:30 pm",
  },
];
