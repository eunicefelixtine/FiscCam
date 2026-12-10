import type { TaxSheet } from "@/lib/domain/types";

/**
 * Fiches simples des impôts (qui, quand, combien, comment payer) — BF-10 (P2), FR/EN.
 */
export const TAX_SHEETS: TaxSheet[] = [
  {
    slug: "igs",
    titleFr: "Impôt Général Synthétique (IGS)",
    titleEn: "General Synthetic Tax (IGS)",
    summaryFr: "Impôt forfaitaire simplifié pour les petits et moyens commerçants.",
    summaryEn: "Simplified flat tax designed for small and medium traders.",
    whoFr:
      "Commerçants, artisans et prestataires personnes physiques réalisant un chiffre d'affaires annuel inférieur à 50 millions FCFA, ou à 30 millions FCFA pour les professions libérales (loi n° 2024/020).",
    whoEn:
      "Sole traders, artisans and service providers with annual turnover below XAF 50 million, or XAF 30 million for liberal professions (Law 2024/020).",
    whenFr:
      "Quatre versements trimestriels aux 15 avril, 15 juillet, 15 octobre et 15 janvier, avec déclaration annuelle au 15 avril. La DSF est due au 15 mars lorsque le chiffre d'affaires atteint 10 millions FCFA.",
    whenEn:
      "Four quarterly instalments on 15 April, 15 July, 15 October and 15 January, with the annual declaration on 15 April. The DSF is due on 15 March once turnover reaches XAF 10 million.",
    howMuchFr:
      "Montant principal fixé par la classe du barème officiel à 10 classes (art. C 40), diminué de 50 % pour les adhérents d'un CGA, puis majoré de 10 % de centimes additionnels communaux. L'IGS est libératoire de la patente. Utilisez le simulateur FiscCam pour une estimation indicative.",
    howMuchEn:
      "Principal amount set by the official 10-class scale (s. C 40), reduced by 50% for CGA members, then increased by 10% local additional centimes. IGS is paid in lieu of the business licence. Use the FiscCam simulator for an indicative estimate.",
    howToPayFr:
      "1. Vérifier votre avis d'imposition ou déclaration sur le portail DGI. 2. Payer chaque versement trimestriel via Mobile Money agréé, banque partenaire ou guichet du centre des impôts rattaché. 3. Conserver la quittance et l'enregistrer dans FiscCam.",
    howToPayEn:
      "1. Check your assessment or return on the DGI portal. 2. Pay each quarterly instalment through approved Mobile Money, partner bank or your tax office counter. 3. Keep the receipt and record it in FiscCam.",
    penaltiesNoteFr:
      "En cas de retard après l'échéance et la période de grâce éventuelle, des intérêts et pénalités de retard s'appliquent sur le solde dû.",
    penaltiesNoteEn:
      "Late filing or payment after the due date and any grace period triggers statutory late-payment penalties on the unpaid balance.",
    relatedGuideSlugs: ["declarer-igs", "obtenir-niu"],
    showSimulatorLink: true,
    sources: [
      "Loi n° 2024/020 du 23 décembre 2024 portant fiscalité locale (art. C 39-C 44)",
      "Code Général des Impôts du Cameroun (CGI 2026)",
      "Portail DGI Cameroun (impots.cm)",
    ],
    validatedDate: "2026-01-15",
  },
  {
    slug: "patente",
    titleFr: "Contribution des patentes",
    titleEn: "Business licence (Patente)",
    summaryFr: "Droit annuel d'exercice d'une activité commerciale ou artisanale.",
    summaryEn: "Annual licence contribution for operating a commercial or craft business.",
    whoFr:
      "Toute personne physique ou morale exerçant une activité commerciale, industrielle ou de prestation de services au Cameroun (sauf exonération légale temporaire pour nouvelles entreprises ou très petits contribuables IGS selon texte en vigueur).",
    whoEn:
      "Any individual or company carrying out a commercial, industrial or service activity in Cameroon (unless temporarily exempted under current rules).",
    whenFr:
      "En début d'exercice (généralement avant fin février pour le renouvellement annuel, ou dans les délais légaux à la création de l'établissement).",
    whenEn:
      "At the start of the fiscal year (typically by late February for annual renewal, or within statutory delays when opening a new establishment).",
    howMuchFr:
      "Calculée selon le chiffre d'affaires déclaré et le secteur d'activité, avec centimes additionnels communaux.",
    howMuchEn:
      "Calculated based on declared turnover and business sector, plus municipal surcharges.",
    howToPayFr:
      "Liquidation auprès de votre Centre des Impôts de rattachement (CIME ou CDI) et règlement par voie bancaire ou électronique officielle, puis retrait du titre de patente à afficher.",
    howToPayEn:
      "Assessed by your assigned Tax Office (CIME or CDI) and paid through official bank or electronic channels; display the issued licence at your premises.",
    penaltiesNoteFr:
      "Le défaut de patente ou le paiement tardif expose à des pénalités proportionnelles et à la fermeture administrative possible lors d'un contrôle.",
    penaltiesNoteEn:
      "Missing or late business licence payment exposes the trader to proportional penalties and potential administrative closure during inspections.",
    relatedGuideSlugs: ["obtenir-niu", "patente"],
    showSimulatorLink: false,
    sources: ["Code Général des Impôts — Contribution des patentes"],
    validatedDate: "2026-01-15",
  },
  {
    slug: "reel",
    titleFr: "Régime du réel",
    titleEn: "Actual regime",
    summaryFr: "Régime de droit commun avec comptabilité complète, TVA et DSF annuelle.",
    summaryEn: "Standard regime with full accounting, VAT and an annual DSF return.",
    whoFr:
      "Entreprises dont le chiffre d'affaires atteint ou dépasse 50 millions FCFA (30 millions pour les professions libérales), ainsi que les cas légalement obligés au réel. Depuis la loi n° 2024/020, il n'existe plus de régime intermédiaire « réel simplifié ».",
    whoEn:
      "Businesses whose turnover reaches or exceeds XAF 50 million (XAF 30 million for liberal professions), and cases legally required to use the actual regime. Since Law 2024/020 there is no intermediate “simplified actual” regime.",
    whenFr:
      "Déclarations mensuelles de TVA et acomptes d'IS au plus tard le 15 du mois suivant, puis Déclaration Statistique et Fiscale (DSF) annuelle au 15 mars.",
    whenEn:
      "Monthly VAT returns and corporate-tax advances by the 15th of the following month, then the annual DSF by 15 March.",
    howMuchFr:
      "Impôt sur les sociétés au taux de 25 % (hors centimes additionnels), acomptes mensuels de 2,2 % du chiffre d'affaires, TVA à 19,25 % et régularisation sur la base de la comptabilité.",
    howMuchEn:
      "Corporate tax at 25% (excluding local centimes), monthly advances of 2.2% of turnover, VAT at 19.25%, reconciled from the accounts.",
    howToPayFr:
      "Télédéclaration sur le portail DGI, édition de l'avis de paiement (AMR / avis d'imposition), puis virement bancaire ou Mobile Money officiel.",
    howToPayEn:
      "File online on the DGI portal, generate the payment notice, then pay via official bank transfer or approved Mobile Money.",
    penaltiesNoteFr:
      "Tout retard sur une déclaration mensuelle ou sur la DSF génère des intérêts de retard mensuels plafonnés.",
    penaltiesNoteEn:
      "Any delay on a monthly return or the annual DSF triggers capped monthly late-payment interest.",
    relatedGuideSlugs: ["declarer-igs", "obtenir-niu"],
    showSimulatorLink: false,
    sources: [
      "Loi n° 2024/020 du 23 décembre 2024 portant fiscalité locale",
      "Code Général des Impôts — impôt sur les sociétés et TVA",
    ],
    validatedDate: "2026-01-15",
  },
  {
    slug: "tva",
    titleFr: "Taxe sur la Valeur Ajoutée (TVA)",
    titleEn: "Value Added Tax (VAT)",
    summaryFr: "Taxe indirecte collectée sur les ventes taxables et reversée mensuellement.",
    summaryEn: "Indirect tax collected on taxable sales and remitted monthly.",
    whoFr:
      "Entreprises assujetties au régime du réel (et cas prévus par la loi). Les commerçants à l'IGS ne facturent pas la TVA.",
    whoEn:
      "Businesses under the actual regime (and cases defined by law). Traders under IGS do not charge VAT.",
    whenFr: "Déclaration et reversement mensuels au plus tard le 15 du mois suivant les opérations.",
    whenEn: "Monthly filing and remittance no later than the 15th of the following month.",
    howMuchFr:
      "Taux général de 19,25 % (17,5 % principal + 10 % centimes additionnels communaux). TVA due = TVA collectée − TVA déductible sur factures conformes.",
    howMuchEn:
      "Standard rate of 19.25% (17.5% base + 10% municipal surcharge). Net VAT due = output VAT − deductible input VAT on compliant invoices.",
    howToPayFr:
      "Déclaration mensuelle en ligne DGI et règlement du solde net par virement ou quittance bancaire avant le 15.",
    howToPayEn:
      "Monthly online filing on the DGI portal and settlement of the net balance by bank transfer before the 15th.",
    penaltiesNoteFr:
      "Le défaut de reversement de TVA collectée entraîne des majorations strictes.",
    penaltiesNoteEn:
      "Failure to remit collected VAT results in strict statutory surcharges.",
    relatedGuideSlugs: ["declarer-igs"],
    showSimulatorLink: false,
    sources: ["Code Général des Impôts — Livre sur la TVA"],
    validatedDate: "2026-01-15",
  },
  {
    slug: "taxe-communale",
    titleFr: "Taxes communales & droits de place",
    titleEn: "Municipal taxes & market stall fees",
    summaryFr: "Redevances locales liées au marché, à la voirie ou à l'enseigne.",
    summaryEn: "Local municipal fees for market stalls, signage or local services.",
    whoFr:
      "Commerçants disposant d'un étal, kiosque, boutique sur voirie ou enseigne commerciale dans une commune camerounaise.",
    whoEn:
      "Traders operating a market stall, kiosk, roadside shop or commercial signboard within a Cameroonian municipality.",
    whenFr:
      "Périodicité variable selon la commune (journalière, mensuelle ou annuelle). À ajouter manuellement dans vos obligations FiscCam.",
    whenEn:
      "Frequency varies by municipality (daily, monthly or annual). Add them manually in your FiscCam obligations.",
    howMuchFr:
      "Barème fixé par délibération municipale selon la surface, l'emplacement et le type d'activité.",
    howMuchEn:
      "Schedule set by municipal council deliberation depending on surface area, location and activity.",
    howToPayFr:
      "Paiement auprès du receveur municipal ou des agents habilités contre remise impérative d'un ticket ou d'une quittance officielle numérotée.",
    howToPayEn:
      "Pay to the municipal treasurer or authorised collectors in exchange for an official numbered ticket or receipt.",
    penaltiesNoteFr:
      "Exigez toujours un reçu officiel et archivez-le dans votre suivi FiscCam pour éviter les doubles réclamations.",
    penaltiesNoteEn:
      "Always request an official receipt and store it in FiscCam to prevent duplicate claims.",
    relatedGuideSlugs: ["patente"],
    showSimulatorLink: false,
    sources: ["Loi sur la fiscalité locale au Cameroun"],
    validatedDate: "2026-01-15",
  },
  {
    slug: "bail-commercial",
    titleFr: "Enregistrement du bail commercial",
    titleEn: "Commercial lease registration",
    summaryFr: "Formalité obligatoire sur le contrat de location de votre boutique.",
    summaryEn: "Mandatory registration of your shop or warehouse rental contract.",
    whoFr:
      "Tout commerçant locataire d'un local professionnel (boutique, magasin, entrepôt) ou propriétaire bailleur selon les clauses du contrat.",
    whoEn:
      "Any trader renting commercial premises (shop, warehouse, office) or landlord depending on contract terms.",
    whenFr:
      "Dans le mois suivant la signature du bail ou son renouvellement.",
    whenEn:
      "Within one month of signing or renewing the commercial lease.",
    howMuchFr:
      "Droit proportionnel sur le loyer annuel cumulé de la période du bail (taux fixé par le CGI selon la nature du bail).",
    howMuchEn:
      "Proportional duty calculated on cumulative annual rent for the lease term (CGI rate based on lease type).",
    howToPayFr:
      "Dépôt du contrat signé au service de l'enregistrement de votre centre des impôts et règlement contre quittance.",
    howToPayEn:
      "Submit the signed contract to the registration desk at your tax office and pay against an official receipt.",
    penaltiesNoteFr:
      "L'enregistrement tardif expose à un doublement ou majoration des droits.",
    penaltiesNoteEn:
      "Late registration triggers statutory surcharges on registration duties.",
    relatedGuideSlugs: ["obtenir-niu", "patente"],
    showSimulatorLink: false,
    sources: ["Code Général des Impôts — Droits d'enregistrement"],
    validatedDate: "2026-01-15",
  },
];

export function getTaxSheet(slug: string): TaxSheet | undefined {
  return TAX_SHEETS.find((item) => item.slug === slug);
}
