import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { requirePageSession } from "@/lib/auth/session";
import { listObligations } from "@/lib/store/repository";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { PaymentForm } from "@/components/payments/payment-form";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: locale === "fr" ? "Nouveau paiement" : "New payment" } : {};
}

export default async function NewPaymentPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePageSession(locale, `/${locale}/paiements/nouveau`);
  const obligations = await listObligations();
  const fr = locale === "fr";
  return (
    <>
      <PageHeader eyebrow={fr ? "Paiements" : "Payments"} title={fr ? "Enregistrer un paiement" : "Record a payment"} subtitle={fr ? "Le paiement est manuel : aucune somme n'est débitée depuis cette application." : "This is manual recordkeeping: no money is moved by this application."} />
      <Card><CardHeader title={fr ? "Informations du paiement" : "Payment information"} subtitle={fr ? "Champs obligatoires sauf référence et preuve" : "Required fields except reference and proof"} /><div className="card-pad"><PaymentForm locale={locale} obligations={obligations} /></div></Card>
    </>
  );
}
