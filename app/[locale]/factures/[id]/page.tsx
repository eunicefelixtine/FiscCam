import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { requirePageSession } from "@/lib/auth/session";
import { getInvoice } from "@/lib/store/repository";
import { amountInWords, formatDate, formatMoney, formatPercent } from "@/lib/domain/money";
import { BackLink, Badge, Card } from "@/components/ui";
import { PrintButton } from "@/components/factures/print-button";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).factures.detailTitle };
}

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const session = await requirePageSession(locale, `/${locale}/factures/${id}`);
  const dict = getDictionary(locale);
  const invoice = await getInvoice(id);
  if (!invoice) notFound();
  const merchant = session.merchant;

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <BackLink href={`/${locale}/factures`} className="">{dict.factures.list}</BackLink>
        <div className="flex items-center gap-2">
          <Badge tone="info">{dict.factures.detailTitle}</Badge>
          <PrintButton label={dict.common.print} />
        </div>
      </div>

      <p className="no-print text-xs text-muted">{dict.factures.printHint}</p>

      <Card className="print-sheet mx-auto max-w-3xl p-6 sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">FiscCam</p>
            <h1 className="mt-1 text-xl font-semibold">{dict.factures.detailTitle}</h1>
            <p className="mt-1 text-sm font-medium text-ink">{invoice.number}</p>
            <p className="text-xs text-muted">{formatDate(invoice.date, locale)}</p>
          </div>
          <div className="text-right text-xs text-muted">
            <p className="font-semibold text-ink">{dict.factures.seller}</p>
            <p>{merchant?.name ?? session.user.fullName}</p>
            {merchant ? (
              <>
                <p>NIU : {merchant.niu}</p>
                <p>{merchant.city}</p>
              </>
            ) : null}
          </div>
        </header>

        <section className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {dict.factures.client}
          </p>
          <p className="mt-1 text-sm font-medium text-ink">{invoice.clientName}</p>
          {invoice.clientPhone ? <p className="text-xs text-muted">{invoice.clientPhone}</p> : null}
        </section>

        <div className="mt-6 overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>{dict.factures.description}</th>
                <th className="text-right">{dict.factures.quantity}</th>
                <th className="text-right">{dict.factures.unitPrice}</th>
                <th className="text-right">{dict.factures.lineTotal}</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((line) => (
                <tr key={line.id}>
                  <td className="text-ink">{line.description}</td>
                  <td className="text-right">{line.quantity}</td>
                  <td className="text-right">{formatMoney(line.unitPriceHT, locale)}</td>
                  <td className="text-right font-medium text-ink">
                    {formatMoney(Math.round(line.quantity * line.unitPriceHT), locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex justify-end">
          <dl className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{dict.factures.totalHT}</dt>
              <dd className="font-medium text-ink">{formatMoney(invoice.totalHT, locale)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">
                {dict.factures.tva} · {invoice.exempt ? "0 %" : formatPercent(invoice.tvaRate, locale)}
              </dt>
              <dd className="font-medium text-ink">{formatMoney(invoice.tvaAmount, locale)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-line pt-2">
              <dt className="font-semibold text-ink">{dict.factures.totalTTC}</dt>
              <dd className="text-lg font-semibold text-primary-dark">
                {formatMoney(invoice.totalTTC, locale)}
              </dd>
            </div>
          </dl>
        </div>

        <p className="mt-5 text-sm text-ink-soft">
          {dict.factures.amountInWords} :{" "}
          <span className="font-medium text-ink">{amountInWords(invoice.totalTTC, locale)}</span>
        </p>

        <footer className="mt-6 border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
          {dict.factures.legal}
        </footer>
      </Card>
    </div>
  );
}
