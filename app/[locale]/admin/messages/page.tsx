import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { checkAdminPageAccess } from "@/lib/auth/session";
import { listAccounts, listBroadcasts } from "@/lib/store/repository";
import { AccessDenied, PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { BroadcastPanel } from "@/components/admin/broadcast-panel";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).adminMessages.title };
}

export default async function AdminMessagesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const { allowed } = await checkAdminPageAccess(
    locale,
    "admin.broadcasts",
    `/${locale}/admin/messages`,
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

  const [accounts, broadcasts] = await Promise.all([listAccounts(), listBroadcasts()]);

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="admin" />
      </div>
      <PageHeader
        eyebrow={dict.nav.admin}
        title={dict.adminMessages.title}
        subtitle={dict.adminMessages.subtitle}
      />
      <BroadcastPanel locale={locale} dict={dict} accounts={accounts} broadcasts={broadcasts} />
    </>
  );
}
