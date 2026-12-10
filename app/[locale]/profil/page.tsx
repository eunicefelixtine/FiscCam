import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { requirePageSession } from "@/lib/auth/session";
import { getMerchantBundle } from "@/lib/store/repository";
import { EmptyState, PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { ProfilePanel } from "@/components/profile/profile-panel";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).profile.title };
}

export default async function ProfilPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const sessionCtx = await requirePageSession(locale, `/${locale}/profil`);
  const merchantId = sessionCtx.merchant?.id ?? "m1";
  const bundle = await getMerchantBundle(merchantId);

  if (!bundle) {
    return (
      <>
        <PageHeader eyebrow={dict.nav.mySpace} title={dict.profile.title} />
        <EmptyState title={dict.common.emptyTitle} description={dict.common.emptyDescription} />
      </>
    );
  }

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="profil" />
      </div>
      <PageHeader
        eyebrow={dict.nav.mySpace}
        title={dict.profile.title}
        subtitle={dict.profile.subtitle}
      />
      <ProfilePanel
        locale={locale}
        dict={dict}
        effectiveRole={sessionCtx.effectiveRole}
        merchant={bundle.merchant}
        owner={sessionCtx.user}
        establishments={bundle.establishments}
        memberships={bundle.memberships}
        history={bundle.history}
      />
    </>
  );
}
