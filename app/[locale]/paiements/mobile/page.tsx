import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { PageHeader, Card, CardHeader, Disclaimer } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: locale === "fr" ? "Paiement Mobile Money" : "Mobile Money payment" } : {};
}

export default async function MobileMoneyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const fr = locale === "fr";
  return (
    <>
      <PageHeader eyebrow={fr ? "Paiements" : "Payments"} title={fr ? "Paiement Mobile Money" : "Mobile Money payment"} subtitle={fr ? "Interface isolée pour MTN MoMo et Orange Money. Aucun débit réel n’est effectué." : "Isolated interface for MTN MoMo and Orange Money. No real debit is made."} />
      <Disclaimer title={fr ? "Intégration P2 préparée" : "P2 integration prepared"}>{fr ? "La confirmation finale exige les identifiants API, le marchand, les callbacks sécurisés et la validation de l’opérateur." : "Final confirmation requires API credentials, merchant setup, secure callbacks and operator approval."}</Disclaimer>
      <Card className="mt-6"><CardHeader title={fr ? "Préparer une demande" : "Prepare a request"} /><div className="card-pad grid gap-4 sm:grid-cols-2"><div><label className="field-label">Opérateur</label><select className="field-input" defaultValue="MTN"><option>MTN MoMo</option><option>Orange Money</option></select></div><div><label className="field-label">{fr ? "Montant" : "Amount"}</label><input className="field-input" inputMode="numeric" placeholder="25 000" /></div><div className="sm:col-span-2"><label className="field-label">{fr ? "Téléphone" : "Phone"}</label><input className="field-input" placeholder="+237 6…" /></div><button className="btn-primary sm:col-span-2" type="button" disabled>{fr ? "Connexion opérateur non configurée" : "Operator connection not configured"}</button></div></Card>
    </>
  );
}
