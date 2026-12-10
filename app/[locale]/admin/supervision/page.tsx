import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary, getRegimeLabel } from "@/lib/i18n/dictionaries";
import { checkAdminPageAccess } from "@/lib/auth/session";
import { getSupervisionMetrics } from "@/lib/store/repository";
import { formatMoney } from "@/lib/domain/money";
import { AccessDenied, Alert, Card, CardHeader, PageHeader, Stat } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { Icon } from "@/components/ui/icon";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).adminStats.title };
}

export default async function SupervisionPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const { allowed } = await checkAdminPageAccess(
    locale,
    "admin.supervision",
    `/${locale}/admin/supervision`,
  );
  if (!allowed) {
    return (
      <AccessDenied
        title={dict.accessDenied.title}
        description={dict.accessDenied.description}
        ctaHref={`/${locale}/profil`}
        ctaLabel={dict.accessDenied.cta}
      />
    );
  }
  const metrics = await getSupervisionMetrics();

  const maxRegime = Math.max(1, ...metrics.usersByRegime.map((item) => item.count));
  const maxChannel = Math.max(1, ...metrics.remindersByChannel.map((item) => item.count));

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="admin" />
      </div>
      <PageHeader
        eyebrow={dict.nav.admin}
        title={dict.adminStats.title}
        subtitle={dict.adminStats.subtitle}
        action={
          <a href="/api/admin/supervision/export" className="btn-secondary" download>
            <Icon name="download" className="size-4" />
            {dict.adminStats.exportCsv}
          </a>
        }
      />

      <Alert tone="info" title={dict.adminStats.notice} />

      <section className="mt-5">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          {dict.adminStats.users}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label={dict.adminStats.totalUsers} value={metrics.totalUsers} />
          <Stat label={dict.adminStats.activeUsers} value={metrics.activeUsers} tone="success" />
          <Stat label={dict.adminStats.suspended} value={metrics.suspendedUsers} tone="danger" />
          <Stat label={dict.adminStats.new30d} value={metrics.newUsers30d} />
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          {dict.adminStats.payments}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label={dict.adminStats.paymentsCount} value={metrics.paymentsCount} />
          <Stat label={dict.adminStats.paymentsTotal} value={formatMoney(metrics.paymentsTotal, locale)} />
          <Stat label={dict.adminStats.invoiceCount} value={metrics.invoiceCount} />
          <Stat label={dict.adminStats.invoiceTotal} value={formatMoney(metrics.invoiceTotal, locale)} />
        </div>
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title={dict.adminStats.reminders} subtitle={dict.adminStats.byChannel} />
          <div className="card-pad space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-primary-soft px-2 py-3">
                <p className="text-xl font-semibold text-primary-dark">{metrics.remindersSent}</p>
                <p className="text-[11px] font-medium text-primary-dark">{dict.adminStats.remindersSent}</p>
              </div>
              <div className="rounded-xl bg-danger-soft px-2 py-3">
                <p className="text-xl font-semibold text-danger">{metrics.remindersFailed}</p>
                <p className="text-[11px] font-medium text-danger">{dict.adminStats.remindersFailed}</p>
              </div>
              <div className="rounded-xl bg-canvas px-2 py-3">
                <p className="text-xl font-semibold text-ink">{metrics.operations30d}</p>
                <p className="text-[11px] font-medium text-muted">{dict.adminStats.operations30d}</p>
              </div>
            </div>
            {metrics.remindersByChannel.length === 0 ? (
              <p className="text-sm text-muted">{dict.adminStats.noData}</p>
            ) : (
              <ul className="space-y-2">
                {metrics.remindersByChannel.map((item) => (
                  <li key={item.channel} className="text-sm">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium uppercase text-ink-soft">{item.channel}</span>
                      <span className="text-muted">{item.count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-canvas">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.round((item.count / maxChannel) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title={dict.adminStats.byRegime} subtitle={dict.adminStats.users} />
          <div className="card-pad">
            {metrics.usersByRegime.length === 0 ? (
              <p className="text-sm text-muted">{dict.adminStats.noData}</p>
            ) : (
              <ul className="space-y-3">
                {metrics.usersByRegime.map((item) => (
                  <li key={item.regime} className="text-sm">
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-ink-soft">{getRegimeLabel(locale, item.regime)}</span>
                      <span className="text-muted">
                        {item.count} {dict.adminStats.count}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-canvas">
                      <div
                        className="h-full rounded-full bg-primary-dark"
                        style={{ width: `${Math.round((item.count / maxRegime) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader title={dict.footer.safety} subtitle={dict.footer.demo} />
        <div className="card-pad grid gap-3 text-xs text-muted sm:grid-cols-3">
          <p>
            {dict.adminStats.notice}
          </p>
          <p>
            {locale === "fr"
              ? "Les montants sont agrégés depuis le référentiel de lecture et ne contiennent aucune donnée personnelle."
              : "Amounts are aggregated from the read model and contain no personal data."}
          </p>
          <p>
            {locale === "fr"
              ? "Export CSV compatible Excel (séparateur virgule, encodage UTF-8)."
              : "Excel-compatible CSV export (comma separator, UTF-8)."}
          </p>
        </div>
      </Card>
    </>
  );
}
