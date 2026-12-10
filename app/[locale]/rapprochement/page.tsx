import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { requirePageSession } from "@/lib/auth/session";
import { listPayments } from "@/lib/store/repository";
import { reconcileMobileMoney, type StatementEntry } from "@/lib/domain/arielle-reports";
import { formatMoney, formatDate } from "@/lib/domain/money";
import { PageHeader, Card, CardHeader, Badge } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: locale === "fr" ? "Rapprochement" : "Reconciliation" } : {};
}

export default async function ReconciliationPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePageSession(locale, `/${locale}/rapprochement`);
  const payments = await listPayments();
  const entries: StatementEntry[] = [
    { id: "st-1", date: "2026-11-18", amount: 60_000, reference: "VIR-20261020-0042", status: "matched" },
    { id: "st-2", date: "2026-11-20", amount: 45_000, reference: "MM-DEMO-4512", status: "proposed" },
  ];
  const result = reconcileMobileMoney(entries, payments);
  const fr = locale === "fr";

  return (
    <>
      <PageHeader eyebrow="BF-23" title={fr ? "Rapprochement Mobile Money" : "Mobile Money reconciliation"} subtitle={fr ? "Proposition de paiements détectés à partir des relevés. Validation humaine obligatoire." : "Payment proposals detected from statements. Human validation is required."} />
      <Card><CardHeader title={fr ? "Résultat du rapprochement" : "Reconciliation result"} subtitle={`${result.matchedCount} ${fr ? "correspondance(s)" : "match(es)"}`} /><div className="card-pad space-y-3">{result.proposedPayments.length === 0 ? <p className="text-sm text-muted">Aucune proposition.</p> : result.proposedPayments.map((entry) => <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-4"><div><p className="font-semibold">{entry.reference}</p><p className="text-xs text-muted">{formatDate(`${entry.date}T12:00:00Z`, locale)} · {formatMoney(entry.amount, locale)}</p></div><Badge tone="warning">{fr ? "À valider" : "Review required"}</Badge></div>)}</div></Card>
    </>
  );
}
