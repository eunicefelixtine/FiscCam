import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { requirePageSession } from "@/lib/auth/session";
import { listInvoices } from "@/lib/store/repository";
import { formatDate, formatMoney } from "@/lib/domain/money";
import { Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).factures.title };
}

export default async function InvoicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePageSession(locale, `/${locale}/factures`);
  const dict = getDictionary(locale);
  const invoices = await listInvoices();

  return (
      <>
        <div className="mx-auto max-w-md mb-8">
          <Illustration illustration="factures" />
        </div>
        <PageHeader
        eyebrow={dict.nav.factures}
        title={dict.factures.title}
        subtitle={dict.factures.subtitle}
        action={
          <Link href={`/${locale}/factures/nouvelle`} className="btn-primary">
            + {dict.factures.newInvoice}
          </Link>
        }
      />

      <Card>
        <CardHeader
          title={dict.factures.list}
          subtitle={`${invoices.length} ${locale === "fr" ? "facture(s)" : "invoice(s)"}`}
        />
        {invoices.length === 0 ? (
          <EmptyState
            title={dict.factures.noInvoices}
            description={dict.factures.noInvoicesHint}
            action={
              <Link href={`/${locale}/factures/nouvelle`} className="btn-primary mt-2">
                {dict.factures.newInvoice}
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{dict.factures.number}</th>
                  <th>{dict.common.date}</th>
                  <th>{dict.factures.client}</th>
                  <th className="text-right">{dict.factures.totalHT}</th>
                  <th className="text-right">{dict.factures.tva}</th>
                  <th className="text-right">{dict.factures.totalTTC}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td className="whitespace-nowrap font-semibold text-ink">{invoice.number}</td>
                    <td className="whitespace-nowrap text-xs">{formatDate(invoice.date, locale)}</td>
                    <td>
                      <span className="font-medium text-ink">{invoice.clientName}</span>
                      <span className="block text-xs text-muted">
                        {invoice.lines.length} {dict.factures.linesCount}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-right">
                      {formatMoney(invoice.totalHT, locale)}
                    </td>
                    <td className="whitespace-nowrap text-right">
                      {invoice.exempt ? <Badge tone="neutral">0</Badge> : formatMoney(invoice.tvaAmount, locale)}
                    </td>
                    <td className="whitespace-nowrap text-right font-semibold text-ink">
                      {formatMoney(invoice.totalTTC, locale)}
                    </td>
                    <td className="text-right">
                      <Link className="link text-xs" href={`/${locale}/factures/${invoice.id}`}>
                        {dict.factures.view}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
