import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { requirePageSession } from "@/lib/auth/session";
import { getPayment, listObligations } from "@/lib/store/repository";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { PaymentForm } from "@/components/payments/payment-form";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: locale === "fr" ? "Fiche paiement" : "Payment details" } : {};
}

export default async function PaymentDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  await requirePageSession(locale, `/${locale}/paiements/${id}`);
  const payment = await getPayment(id);
  if (!payment) notFound();
  const obligations = await listObligations();
  const fr = locale === "fr";

  return (
    <>
      <PageHeader eyebrow={fr ? "Paiements" : "Payments"} title={fr ? "Modifier ou annuler" : "Edit or cancel"} subtitle={fr ? "Toute modification ou annulation doit rester traçable." : "Every edit or cancellation remains traceable."} />
      <Card><CardHeader title={fr ? "Fiche du paiement" : "Payment record"} subtitle={payment.id} /><div className="card-pad"><PaymentForm locale={locale} obligations={obligations} payment={payment} /></div></Card>
    </>
  );
}
