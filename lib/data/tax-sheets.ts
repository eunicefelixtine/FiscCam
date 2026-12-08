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
      "Commerçants, artisans et prestataires personnes physiques réalisant un chiffre d'affaires annuel inférieur au seuil légal du réel simplifié (généralement jusqu'à 50 millions FCFA selon la loi de finances).",
    whoEn:
      "Sole traders, artisans and service providers whose annual turnover remains below the simplified actual regime threshold (generally up to 50 million FCFA under the Finance Act).",
    whenFr:
      "Déclaration et paiement annuels ou trimestriels selon le calendrier de la DGI (échéance de référence au 30 avril dans le paramétrage courant).",
    whenEn:
      "Annual or quarterly filing and payment according to the DGI calendar (reference deadline on April 30 in current parameters).",
    howMuchFr:
      "Montant forfaitaire fixé par tranche de chiffre d'affaires annuel dans le barème en vigueur. Utilisez le simulateur FiscCam pour obtenir une estimation indicative.",
    howMuchEn:
      "Fixed bracket amount determined by annual turnover under the active Finance Act scale. Use the FiscCam simulator for an indicative estimate.",
    howToPayFr:
      "1. Vérifier votre avis d'imposition ou déclaration sur le portail DGI. 2. Payer via Mobile Money agréé, banque partenaire ou guichet du centre des impôts rattaché. 3. Conserver la quittance et l'enregistrer dans FiscCam.",
    howToPayEn:
      "1. Check your assessment or return on the DGI portal. 2. Pay through approved Mobile Money, partner bank or your tax office counter. 3. Keep the receipt and record it in FiscCam.",
    penaltiesNoteFr:
      "En cas de retard après l'échéance et la période de grâce éventuelle, des intérêts et pénalités de retard s'appliquent sur le solde dû.",
    penaltiesNoteEn:
      "Late filing or payment after the due date and any grace period triggers statutory late-payment penalties on the unpaid balance.",
    relatedGuideSlugs: ["declarer-igs", "obtenir-niu"],
    showSimulatorLink: true,
    sources: ["Code Général des Impôts du Cameroun (CGI)", "Portail DGI Cameroun (impots.cm)"],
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
    slug: "reel-simplifie",
    titleFr: "Régime du réel simplifié",
    titleEn: "Simplified actual regime",
    summaryFr: "Régime intermédiaire avec acomptes trimestriels et comptabilité allégée.",
    summaryEn: "Intermediate regime with quarterly instalments and simplified accounting.",
    whoFr:
      "Commerçants et PME dont le chiffre d'affaires annuel dépasse le plafond de l'IGS sans atteindre le seuil du régime réel normal.",
    whoEn:
      "Traders and SMEs whose annual turnover exceeds the IGS cap without reaching the full actual regime threshold.",
    whenFr:
      "Acomptes trimestriels (échéance de référence au 15 du mois suivant le trimestre) et Déclaration Statistique et Fiscale (DSF) annuelle au 15 mars.",
    whenEn:
      "Quarterly instalments (reference deadline on the 15th following each quarter) and annual DSF return by March 15.",
    howMuchFr:
      "Taux proportionnel sur le chiffre d'affaires ou minimum de perception fixé par la loi de finances, régularisé en fin d'exercice.",
    howMuchEn:
      "Proportional rate on turnover or statutory minimum contribution under the Finance Act, reconciled at year-end.",
    howToPayFr:
      "Télédéclaration sur le portail DGI, édition de l'avis de paiement (AMR / avis d'imposition), puis virement bancaire ou Mobile Money officiel.",
    howToPayEn:
      "File online on the DGI portal, generate the payment notice, then pay via official bank transfer or approved Mobile Money.",
    penaltiesNoteFr:
      "Tout retard sur un acompte trimestriel ou sur la DSF génère des intérêts de retard mensuels plafonnés.",
    penaltiesNoteEn:
      "Any delay on a quarterly instalment or the annual DSF triggers capped monthly late-payment interest.",
    relatedGuideSlugs: ["declarer-igs", "obtenir-niu"],
    showSimulatorLink: true,
    sources: ["Code Général des Impôts", "Loi de finances annuelle"],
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
