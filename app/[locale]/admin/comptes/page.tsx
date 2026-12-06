import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getSessionActor, isAdminRoleEnforced } from "@/lib/auth/actor";
import { hasPermission } from "@/lib/domain/accounts";
import { listAccounts, listAuditLogs } from "@/lib/store/repository";
import { AccessDenied, Alert, PageHeader } from "@/components/ui";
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

  const actorInfo = await getSessionActor();
  const denied =
    (actorInfo.role === "DEMO_ADMIN" && actorInfo.isEnforced) ||
    (actorInfo.role !== "DEMO_ADMIN" && !hasPermission(actorInfo.role, "admin.users"));

  if (denied) {
    return (
      <AccessDenied
        title={dict.accessDenied.title}
        description={dict.accessDenied.description}
        ctaHref={`/${locale}/connexion`}
        ctaLabel={dict.auth.signIn}
      />
    );
  }

  const [accounts, auditLogs] = await Promise.all([listAccounts(), listAuditLogs(20)]);
  const userLogs = auditLogs.filter((l) => l.action.startsWith("user."));

  return (
    <>
      <PageHeader
        eyebrow={dict.nav.admin}
        title={dict.adminAccounts.title}
        subtitle={dict.adminAccounts.subtitle}
      />
      {!isAdminRoleEnforced() && actorInfo.role === "DEMO_ADMIN" ? (
        <div className="mb-5">
          <Alert tone="warning" title={dict.adminRules.actor}>
            {locale === "fr"
              ? `Mode démonstration : les actions sont journalisées sous « ${actorInfo.actor} ».`
              : `Demo mode: actions are logged as “${actorInfo.actor}”.`}
          </Alert>
        </div>
      ) : null}
      <AccountsPanel locale={locale} dict={dict} accounts={accounts} auditLogs={userLogs} />
    </>
  );
}
