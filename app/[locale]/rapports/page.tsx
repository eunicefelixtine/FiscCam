import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { requirePageSession } from "@/lib/auth/session";
import { listObligations, listPayments } from "@/lib/store/repository";
import { paymentReport, paymentTaxReport, paymentsToCsv, type ReportPeriod } from "@/lib/domain/arielle-reports";
import { formatMoney } from "@/lib/domain/money";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { PrintButton } from "@/components/payments/print-button";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: locale === "fr" ? "Rapports" : "Reports" } : {};
}

export default async function ReportsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ period?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePageSession(locale, `/${locale}/rapports`);
  const fr = locale === "fr";
  const query = await searchParams;
  const period: ReportPeriod = query.period === "quarterly" || query.period === "annual" ? query.period : "monthly";
  const [payments, obligations] = await Promise.all([listPayments(), listObligations()]);
  const taxByObligation = Object.fromEntries(obligations.map((obligation) => [obligation.id, obligation.taxType]));
  const timeRows = paymentReport(payments, period);
  const taxRows = paymentTaxReport(payments, taxByObligation);
  const total = payments.filter((payment) => payment.status === "recorded").reduce((sum, payment) => sum + payment.amount, 0);
  const csv = paymentsToCsv(payments);
  const dataUrl = `data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFF" + csv)}`;

  return (
    <>
      <PageHeader eyebrow={fr ? "Rapports & exports" : "Reports & exports"} title={fr ? "Rapports de paiements" : "Payment reports"} subtitle={fr ? "Synthèses mensuelles, trimestrielles et annuelles cohérentes avec l’historique." : "Monthly, quarterly and annual summaries aligned with payment history."} />
      <Card>
        <CardHeader title={fr ? "Période" : "Period"} action={<form method="get" className="flex gap-2"><select name="period" defaultValue={period} className="field-input py-1.5 text-xs"><option value="monthly">{fr ? "Mensuel" : "Monthly"}</option><option value="quarterly">{fr ? "Trimestriel" : "Quarterly"}</option><option value="annual">{fr ? "Annuel" : "Annual"}</option></select><button className="btn-secondary px-3 py-2 text-xs" type="submit">OK</button></form>} />
        <div className="card-pad">
          <p className="text-sm text-muted">{fr ? "Montant total enregistré" : "Total recorded"}</p>
          <p className="mt-1 text-3xl font-semibold">{formatMoney(total, locale)}</p>
          <div className="mt-6 space-y-3">
            {timeRows.map((row) => {
              const max = Math.max(...timeRows.map((item) => item.amount), 1);
              return <div key={row.key}><div className="mb-1 flex justify-between text-xs"><span>{row.label}</span><strong>{formatMoney(row.amount, locale)}</strong></div><div className="h-3 overflow-hidden rounded-full bg-canvas"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(3, row.amount / max * 100)}%` }} /></div></div>;
            })}
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card><CardHeader title={fr ? "Par impôt" : "By tax"} /><div className="card-pad space-y-3">{taxRows.map((row) => <div key={row.key} className="flex justify-between rounded-xl border border-line p-3 text-sm"><span>{row.label}</span><strong>{formatMoney(row.amount, locale)}</strong></div>)}</div></Card>
        <Card><CardHeader title={fr ? "Exports" : "Exports"} /><div className="card-pad flex flex-wrap gap-3"><a className="btn-primary" href={dataUrl} download="rapport-paiements.csv">Excel / CSV</a><PrintButton label={fr ? "PDF / impression" : "PDF / print"} /></div></Card>
      </div>
    </>
  );
}
