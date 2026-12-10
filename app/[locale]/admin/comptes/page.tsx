import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { checkAdminPageAccess } from "@/lib/auth/session";
import { listAccounts, listAuditLogs } from "@/lib/store/repository";
import { AccessDenied, PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { AccountsPanel } from "@/components/admin/accounts-panel";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).adminAccounts.title };
}

export default async function AdminAccountsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const { allowed } = await checkAdminPageAccess(
    locale,
    "admin.users",
    `/${locale}/admin/comptes`,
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

  const [accounts, auditLogs] = await Promise.all([listAccounts(), listAuditLogs(20)]);
  const userLogs = auditLogs.filter((l) => l.action.startsWith("user."));

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="admin" />
      </div>
      <PageHeader
        eyebrow={dict.nav.admin}
        title={dict.adminAccounts.title}
        subtitle={dict.adminAccounts.subtitle}
      />
      <AccountsPanel locale={locale} dict={dict} accounts={accounts} auditLogs={userLogs} />
    </>
  );
}
