import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { listAuditLogs, listRuleSets } from "@/lib/store/repository";
import { checkAdminPageAccess } from "@/lib/auth/session";
import { formatDate } from "@/lib/domain/money";
import { AccessDenied, Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).adminRules.title };
}

export default async function AdminRulesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const { allowed } = await checkAdminPageAccess(locale, "admin.rules", `/${locale}/admin/regles`);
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
  const [ruleSets, auditLogs] = await Promise.all([listRuleSets(), listAuditLogs(12)]);

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="admin" />
      </div>
      <PageHeader
        eyebrow={dict.nav.admin}
        title={dict.adminRules.title}
        subtitle={dict.adminRules.subtitle}
        action={
          <Link href={`/${locale}/admin/regles/nouvelle`} className="btn-primary">
            + {dict.adminRules.newVersion}
          </Link>
        }
      />

      <Card className="mt-5">
        <CardHeader title={dict.adminRules.list} subtitle={`${ruleSets.length} ${locale === "fr" ? "version(s)" : "version(s)"}`} />
        {ruleSets.length === 0 ? (
          <EmptyState title={dict.home.noRules} />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{dict.adminRules.year}</th>
                  <th>{dict.adminRules.version}</th>
                  <th>{dict.adminRules.status}</th>
                  <th>{dict.adminRules.source}</th>
                  <th>{dict.adminRules.sourceDate}</th>
                  <th>{dict.adminRules.updatedAt}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {ruleSets.map((rules) => (
                  <tr key={rules.id}>
                    <td className="font-semibold text-ink">{rules.year}</td>
                    <td>v{rules.version}</td>
                    <td>
                      <Badge
                        tone={
                          rules.status === "published"
                            ? "success"
                            : rules.status === "draft"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {dict.adminRules.statusLabels[rules.status]}
                      </Badge>
                    </td>
                    <td className="max-w-xs text-xs">{rules.source}</td>
                    <td className="whitespace-nowrap text-xs">{formatDate(rules.sourceDate, locale)}</td>
                    <td className="whitespace-nowrap text-xs">{formatDate(rules.updatedAt, locale)}</td>
                    <td className="text-right">
                      <Link href={`/${locale}/admin/regles/${rules.id}`} className="link text-xs">
                        {rules.status === "draft" ? dict.adminRules.edit : dict.common.details}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="mt-5">
        <CardHeader title={dict.adminRules.audit} subtitle={`${auditLogs.length}`} />
        {auditLogs.length === 0 ? (
          <EmptyState title={dict.adminRules.auditEmpty} />
        ) : (
          <ul className="divide-y divide-line">
            {auditLogs.map((log) => (
              <li key={log.id} className="flex flex-wrap items-start justify-between gap-2 px-5 py-3 text-sm sm:px-6">
                <div className="min-w-0">
                  <p className="font-medium text-ink">
                    <span className="font-mono text-xs text-primary-dark">{log.action}</span> ·{" "}
                    {log.detail}
                  </p>
                  <p className="text-xs text-muted">
                    {log.actor} · {log.entity} {log.entityId.slice(0, 12)}
                  </p>
                </div>
                <time className="text-xs text-muted" dateTime={log.createdAt}>
                  {formatDate(log.createdAt, locale)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
