import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { requirePageSession } from "@/lib/auth/session";
import { listObligations, listPayments } from "@/lib/store/repository";
import { recalculerObligation, obligationSummary } from "@/lib/domain/payments";
import { formatMoney, formatDate } from "@/lib/domain/money";
import { Badge, Card, CardHeader, EmptyState, PageHeader, Stat } from "@/components/ui";
import { Illustration } from "@/components/illustrations";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: locale === "fr" ? "Paiements" : "Payments" } : {};
}

export default async function PaymentsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tax?: string; from?: string; to?: string; status?: string; q?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePageSession(locale, `/${locale}/paiements`);
  const query = await searchParams;
  const obligations = await listObligations();
  const payments = await listPayments();
  const summary = obligationSummary(obligations, payments);
  const fr = locale === "fr";

  const visible = payments.filter((payment) => {
    const obligation = obligations.find((item) => item.id === payment.obligationId);
    if (!obligation) return false;
    if (query.tax && query.tax !== "all" && obligation.taxType !== query.tax) return false;
    if (query.status && query.status !== "all" && payment.status !== query.status) return false;
    if (query.from && payment.date < query.from) return false;
    if (query.to && payment.date > query.to) return false;
    const haystack = `${obligation.taxType} ${obligation.taxTypeLabelFr} ${obligation.taxTypeLabelEn} ${payment.reference ?? ""}`.toLowerCase();
    if (query.q && !haystack.includes(query.q.toLowerCase())) return false;
    return true;
  });

  const taxTypes = [...new Set(obligations.map((item) => item.taxType))];

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="paiements" />
      </div>
      <PageHeader eyebrow={fr ? "Paiements & tableau de bord" : "Payments & dashboard"} title={fr ? "Mes paiements" : "My payments"} subtitle={fr ? "Suivez les paiements enregistrés et les soldes restant à régler." : "Track recorded payments and balances to settle."} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={fr ? "Total payé" : "Total paid"} value={formatMoney(summary.totalPaid, locale)} />
        <Stat label={fr ? "Reste à payer" : "Remaining"} value={formatMoney(summary.remaining, locale)} />
        <Stat label={fr ? "Prochaine échéance" : "Next deadline"} value={summary.nextDeadline ? formatDate(`${summary.nextDeadline}T12:00:00Z`, locale) : "—"} />
        <Stat label={fr ? "Obligations en retard" : "Overdue obligations"} value={String(summary.lateCount)} />
      </div>

      <div className="mt-6 flex justify-end">
        <Link className="btn-primary" href={`/${locale}/paiements/nouveau`}>{fr ? "+ Nouveau paiement" : "+ New payment"}</Link>
      </div>

      <Card className="mt-6">
        <CardHeader title={fr ? "Obligations" : "Obligations"} subtitle={`${obligations.length} ${fr ? "obligation(s)" : "obligation(s)"}`} />
        <div className="card-pad grid gap-3 lg:grid-cols-3">
          {obligations.map((obligation) => {
            const updated = recalculerObligation(obligation, payments);
            const paid = payments.filter((payment) => payment.obligationId === obligation.id && payment.status === "recorded").reduce((sum, payment) => sum + payment.amount, 0);
            return (
              <div key={obligation.id} className="rounded-2xl border border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{fr ? obligation.taxTypeLabelFr : obligation.taxTypeLabelEn}</p>
                    <p className="mt-1 text-xs text-muted">{obligation.period} · {formatDate(`${obligation.dueDate}T12:00:00Z`, locale)}</p>
                  </div>
                  <Badge tone={updated.status === "late" ? "danger" : updated.status === "paid" ? "success" : "warning"}>{updated.status}</Badge>
                </div>
                <dl className="mt-3 space-y-1 text-xs">
                  <div className="flex justify-between"><dt className="text-muted">{fr ? "Dû" : "Due"}</dt><dd className="font-semibold">{formatMoney(obligation.amountDue, locale)}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">{fr ? "Payé" : "Paid"}</dt><dd className="font-semibold">{formatMoney(paid, locale)}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">{fr ? "Solde" : "Balance"}</dt><dd className="font-semibold">{formatMoney(Math.max(0, obligation.amountDue - paid), locale)}</dd></div>
                </dl>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="mt-6">
        <CardHeader title={fr ? "Historique des paiements" : "Payment history"} subtitle={`${visible.length} ${fr ? "résultat(s)" : "result(s)"}`} action={
          <form method="get" className="flex flex-wrap items-end gap-2">
            <input name="q" defaultValue={query.q} className="field-input py-1.5 text-xs" placeholder={fr ? "Référence ou impôt" : "Reference or tax"} />
            <select name="tax" defaultValue={query.tax ?? "all"} className="field-input py-1.5 text-xs"><option value="all">{fr ? "Tous impôts" : "All taxes"}</option>{taxTypes.map((tax) => <option key={tax} value={tax}>{tax}</option>)}</select>
            <input name="from" type="date" defaultValue={query.from} className="field-input py-1.5 text-xs" />
            <input name="to" type="date" defaultValue={query.to} className="field-input py-1.5 text-xs" />
            <select name="status" defaultValue={query.status ?? "all"} className="field-input py-1.5 text-xs"><option value="all">{fr ? "Tous statuts" : "All statuses"}</option><option value="recorded">{fr ? "Enregistré" : "Recorded"}</option><option value="cancelled">{fr ? "Annulé" : "Cancelled"}</option></select>
            <button type="submit" className="btn-secondary px-3 py-2 text-xs">{fr ? "Filtrer" : "Filter"}</button>
          </form>
        } />
        {visible.length === 0 ? <div className="card-pad"><EmptyState title={fr ? "Aucun paiement" : "No payments"} description={fr ? "Modifiez les filtres ou enregistrer votre premier paiement." : "Change filters or record your first payment."} /></div> : (
          <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>{fr ? "Date" : "Date"}</th><th>{fr ? "Impôt" : "Tax"}</th><th>{fr ? "Montant" : "Amount"}</th><th>{fr ? "Mode" : "Method"}</th><th>{fr ? "Référence" : "Reference"}</th><th>{fr ? "Statut" : "Status"}</th><th /></tr></thead><tbody>{visible.map((payment) => { const obligation = obligations.find((item) => item.id === payment.obligationId); return <tr key={payment.id}><td>{formatDate(`${payment.date}T12:00:00Z`, locale)}</td><td>{obligation ? (fr ? obligation.taxTypeLabelFr : obligation.taxTypeLabelEn) : payment.obligationId}</td><td className="font-semibold">{formatMoney(payment.amount, locale)}</td><td>{payment.method}</td><td>{payment.reference ?? "—"}</td><td><Badge tone={payment.status === "cancelled" ? "danger" : "success"}>{payment.status}</Badge></td><td><Link className="link text-xs" href={`/${locale}/paiements/${payment.id}`}>{fr ? "Voir" : "View"}</Link></td></tr>; })}</tbody></table></div>
        )}
      </Card>
    </>
  );
}
