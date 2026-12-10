import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { requirePageSession } from "@/lib/auth/session";
import { listOperations } from "@/lib/store/repository";
import { categoriesFor, categoryLabel, getCategory, periodTotals } from "@/lib/domain/operations";
import { formatMoney } from "@/lib/domain/money";
import { Badge, Card, CardHeader, EmptyState, PageHeader, Stat } from "@/components/ui";
import { OperationForm } from "@/components/operations/operation-form";
import { OfflineQueuePanel } from "@/components/operations/offline-queue-panel";
import { Illustration } from "@/components/illustrations";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).operations.title };
}

function defaultRange() {
  const now = new Date();
  return { from: `${now.getUTCFullYear()}-01-01`, to: now.toISOString().slice(0, 10) };
}

export default async function OperationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ from?: string; to?: string; category?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePageSession(locale, `/${locale}/operations`);
  const dict = getDictionary(locale);
  const query = await searchParams;
  const range = defaultRange();
  const from = query.from ?? range.from;
  const to = query.to ?? range.to;
  const categoryFilter = query.category && query.category !== "all" ? query.category : null;

  const { sales, expenses } = await listOperations();
  const totals = periodTotals(sales, expenses, from, to);

  const visibleSales = sales.filter(
    (sale) =>
      sale.date >= from &&
      sale.date <= to &&
      (!categoryFilter || sale.categoryId === categoryFilter),
  );
  const visibleExpenses = expenses.filter(
    (expense) =>
      expense.date >= from &&
      expense.date <= to &&
      (!categoryFilter || expense.categoryId === categoryFilter),
  );

  const rows = [
    ...visibleSales.map((sale) => ({ ...sale, kind: "sale" as const })),
    ...visibleExpenses.map((expense) => ({ ...expense, kind: "expense" as const })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1));

  const expenseCategories = categoriesFor("expense");
  const saleCategories = categoriesFor("sale");

  return (
      <>
        <div className="mx-auto max-w-md mb-8">
          <Illustration illustration="operations" />
        </div>
        <PageHeader
        eyebrow={dict.nav.operations}
        title={dict.operations.title}
        subtitle={dict.operations.subtitle}
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px] xl:items-start">
        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader title={dict.operations.addSale} subtitle={dict.nav.operations} />
            <div className="card-pad">
              <OperationForm
                locale={locale}
                dict={dict}
                kind="sale"
                categories={saleCategories}
              />
            </div>
          </Card>
          <Card>
            <CardHeader title={dict.operations.addExpense} subtitle={dict.operations.noteTitle} />
            <div className="card-pad">
              <OperationForm
                locale={locale}
                dict={dict}
                kind="expense"
                categories={expenseCategories}
              />
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title={dict.operations.totals}
              subtitle={`${from} → ${to}`}
            />
            <dl className="card-pad space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">{dict.operations.sales}</dt>
                <dd className="font-semibold text-ink">{formatMoney(totals.sales, locale)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">{dict.operations.expenses}</dt>
                <dd className="font-semibold text-ink">{formatMoney(totals.expenses, locale)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">{dict.operations.deductibleTotal}</dt>
                <dd className="font-semibold text-primary-dark">
                  {formatMoney(totals.deductibleExpenses, locale)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
                <dt className="font-medium text-ink">{dict.operations.result}</dt>
                <dd className="text-lg font-semibold text-ink">{formatMoney(totals.result, locale)}</dd>
              </div>
            </dl>
          </Card>

          <OfflineQueuePanel locale={locale} dict={dict} />

          <Card className="card-pad">
            <h2 className="text-sm font-semibold">{dict.operations.noteTitle}</h2>
            <p className="mt-2 text-xs leading-relaxed text-muted">{dict.operations.noteText}</p>
          </Card>
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader
          title={dict.operations.registry}
          subtitle={`${rows.length} ${locale === "fr" ? "opération(s)" : "operation(s)"}`}
          action={
            <form className="flex flex-wrap items-end gap-2" method="get">
              <div>
                <label className="field-label text-xs" htmlFor="from">
                  {dict.common.from}
                </label>
                <input id="from" name="from" type="date" defaultValue={from} className="field-input py-1.5 text-xs" />
              </div>
              <div>
                <label className="field-label text-xs" htmlFor="to">
                  {dict.common.to}
                </label>
                <input id="to" name="to" type="date" defaultValue={to} className="field-input py-1.5 text-xs" />
              </div>
              <div>
                <label className="field-label text-xs" htmlFor="category">
                  {dict.operations.filterCategory}
                </label>
                <select
                  id="category"
                  name="category"
                  defaultValue={categoryFilter ?? "all"}
                  className="field-input py-1.5 text-xs"
                >
                  <option value="all">{dict.common.all}</option>
                  {[...saleCategories, ...expenseCategories].map((category) => (
                    <option key={category.id} value={category.id}>
                      {locale === "fr" ? category.labelFr : category.labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn-secondary px-3 py-2 text-xs">
                {dict.common.filter}
              </button>
            </form>
          }
        />

        {rows.length === 0 ? (
          <EmptyState
            title={dict.operations.noOperations}
            description={dict.operations.noOperationsHint}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{dict.common.date}</th>
                  <th>{dict.common.label}</th>
                  <th>{dict.common.category}</th>
                  <th className="text-right">{dict.common.amount}</th>
                  <th>{dict.operations.deductible}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const category = getCategory(row.categoryId);
                  const tone =
                    row.kind === "sale"
                      ? { label: dict.operations.tabSales, color: "info" as const }
                      : category?.deductibility === "full"
                        ? { label: dict.operations.deductible, color: "success" as const }
                        : category?.deductibility === "partial"
                          ? { label: dict.operations.partial, color: "warning" as const }
                          : { label: dict.operations.nonDeductible, color: "neutral" as const };
                  return (
                    <tr key={`${row.kind}-${row.id}`}>
                      <td className="whitespace-nowrap text-xs">{row.date}</td>
                      <td>
                        <span className="font-medium text-ink">{row.label}</span>
                        {row.syncedFromOffline ? (
                          <span className="ml-2 align-middle">
                            <Badge tone="info">{dict.operations.syncedBadge}</Badge>
                          </span>
                        ) : null}
                      </td>
                      <td className="text-xs">{categoryLabel(row.categoryId, locale)}</td>
                      <td className="whitespace-nowrap text-right font-semibold text-ink">
                        {formatMoney(row.amount, locale)}
                      </td>
                      <td>
                        <Badge tone={tone.color}>{tone.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat
          label={dict.operations.sales}
          value={formatMoney(totals.sales, locale)}
          hint={`${from} → ${to}`}
        />
        <Stat
          label={dict.operations.deductibleTotal}
          value={formatMoney(totals.deductibleExpenses, locale)}
          hint={dict.operations.noteTitle}
        />
        <Stat
          label={dict.operations.result}
          value={formatMoney(totals.result, locale)}
          hint={dict.operations.expenses}
        />
      </div>
    </>
  );
}
