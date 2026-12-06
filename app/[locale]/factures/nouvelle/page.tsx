import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { requirePageSession } from "@/lib/auth/session";
import { getActiveRuleSet } from "@/lib/store/repository";
import { InvoiceForm } from "@/components/factures/invoice-form";
import { PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).factures.newInvoice };
}

export default async function NewInvoicePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePageSession(locale, `/${locale}/factures/nouvelle`);
  const dict = getDictionary(locale);
  const rules = await getActiveRuleSet(new Date().getFullYear());

  return (
    <>
      <PageHeader
        eyebrow={dict.nav.factures}
        title={dict.factures.newInvoice}
        subtitle={dict.factures.subtitle}
      />
      <InvoiceForm locale={locale} dict={dict} tvaRate={rules?.tvaRate ?? 0.1925} />
    </>
  );
}
