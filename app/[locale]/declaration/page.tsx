import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary, getRegimeLabel } from "@/lib/i18n/dictionaries";
import { requirePageSession } from "@/lib/auth/session";
import { getActiveRuleSet, listOperations } from "@/lib/store/repository";
import { periodTotals } from "@/lib/domain/operations";
import { estimateTax } from "@/lib/domain/tax";
import { formatMoney } from "@/lib/domain/money";
import { Alert, Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).declaration.title };
}

const REGIMES = ["IGS", "REEL"] as const;

export default async function DeclarationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ from?: string; to?: string; regime?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePageSession(locale, `/${locale}/declaration`);
  const dict = getDictionary(locale);
  const query = await searchParams;
  const year = new Date().getUTCFullYear();
  const from = query.from ?? `${year}-01-01`;
  const to = query.to ?? new Date().toISOString().slice(0, 10);
  const regime = REGIMES.includes(query.regime as (typeof REGIMES)[number])
    ? (query.regime as (typeof REGIMES)[number])
    : "IGS";

  const [{ sales, expenses }, rules] = await Promise.all([listOperations(), getActiveRuleSet(year)]);
  const totals = periodTotals(sales, expenses, from, to);
  const estimate =
    rules && totals.sales > 0 ? estimateTax(regime, totals.sales, rules) : null;

  return (
      <>
        <div className="mx-auto max-w-md mb-8">
          <Illustration illustration="declaration" />
        </div>
        <PageHeader
          eyebrow={dict.nav.declaration}
          title={dict.declaration.title}
          subtitle={dict.declaration.subtitle}
        />

      <Card>
        <CardHeader title={dict.declaration.period} subtitle={dict.declaration.prefill} />
        <form method="get" className="card-pad flex flex-wrap items-end gap-3">
          <div>
            <label className="field-label text-xs" htmlFor="from">
              {dict.common.from}
            </label>
            <input id="from" name="from" type="date" defaultValue={from} className="field-input" />
          </div>
          <div>
            <label className="field-label text-xs" htmlFor="to">
              {dict.common.to}
            </label>
            <input id="to" name="to" type="date" defaultValue={to} className="field-input" />
          </div>
          <div>
            <label className="field-label text-xs" htmlFor="regime">
              {dict.simulateur.regime}
            </label>
            <select id="regime" name="regime" defaultValue={regime} className="field-input">
              {REGIMES.map((option) => (
                <option key={option} value={option}>
                  {getRegimeLabel(locale, option)}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary">
            {dict.declaration.compute}
          </button>
        </form>
      </Card>

      {totals.sales === 0 ? (
        <Card className="mt-5">
          <EmptyState
            title={dict.declaration.empty}
            description={dict.declaration.emptyHint}
            action={
              <Link href={`/${locale}/operations`} className="btn-primary mt-2">
                {dict.nav.operations}
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px] lg:items-start">
          <Card>
            <CardHeader
              title={dict.declaration.summary}
              subtitle={`${from} → ${to}`}
              action={<Badge tone="warning">{dict.disclaimer.badge}</Badge>}
            />
            <div className="card-pad">
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4 border-b border-line pb-3">
                  <dt className="text-muted">{dict.declaration.sales}</dt>
                  <dd className="text-lg font-semibold text-ink">{formatMoney(totals.sales, locale)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted">{dict.declaration.expenses}</dt>
                  <dd className="font-medium text-ink">{formatMoney(totals.expenses, locale)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted">{dict.declaration.deductible}</dt>
                  <dd className="font-medium text-primary-dark">
                    {formatMoney(totals.deductibleExpenses, locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-line pt-3">
                  <dt className="font-medium text-ink">{dict.declaration.result}</dt>
                  <dd className="text-lg font-semibold text-ink">{formatMoney(totals.result, locale)}</dd>
                </div>
              </dl>

              <div className="mt-5">
                <Alert tone="warning" title={dict.disclaimer.badge}>
                  {dict.declaration.note}
                </Alert>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title={dict.declaration.taxEstimate}
              subtitle={getRegimeLabel(locale, regime)}
            />
            <div className="card-pad">
              {estimate && estimate.estimable ? (
                <>
                  <p className="text-3xl font-semibold text-primary-dark">
                    {formatMoney(estimate.amount, locale)}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {locale === "fr" ? estimate.methodFr : estimate.methodEn}
                  </p>
                  <dl className="mt-4 space-y-2 border-t border-line pt-3 text-xs text-muted">
                    <div className="flex justify-between gap-2">
                      <dt>{dict.simulateur.rulesVersion}</dt>
                      <dd className="font-medium text-ink">
                        {estimate.ruleYear} · v{estimate.ruleVersion}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>{dict.simulateur.sourceDate}</dt>
                      <dd className="font-medium text-ink">{estimate.sourceDate}</dd>
                    </div>
                  </dl>
                  {estimate.ruleStatus !== "published" ? (
                    <p className="mt-3">
                      <Badge tone="warning">{dict.disclaimer.provisional}</Badge>
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="text-sm text-muted">{dict.simulateur.notEstimable}</p>
              )}
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
