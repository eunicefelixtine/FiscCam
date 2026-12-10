import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { requirePageSession } from "@/lib/auth/session";
import { getMerchantBundle, listObligationsWithStatus } from "@/lib/store/repository";
import { Disclaimer, PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { ObligationsPanel } from "@/components/obligations/obligations-panel";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).obligations.title };
}

export default async function ObligationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const sessionCtx = await requirePageSession(locale, `/${locale}/obligations`);
  const merchantId = sessionCtx.merchant?.id ?? "m1";

  const [bundle, obligations] = await Promise.all([
    getMerchantBundle(merchantId),
    listObligationsWithStatus(merchantId),
  ]);

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="obligations" />
      </div>
      <PageHeader
        eyebrow={dict.nav.mySpace}
        title={dict.obligations.title}
        subtitle={dict.obligations.subtitle}
      />
      <div className="mb-5">
        <Disclaimer title={dict.disclaimer.badge}>{dict.disclaimer.text}</Disclaimer>
      </div>
      <ObligationsPanel
        locale={locale}
        dict={dict}
        effectiveRole={sessionCtx.effectiveRole}
        obligations={obligations}
        establishments={bundle?.establishments ?? []}
        defaultYear={new Date().getUTCFullYear()}
      />
    </>
  );
}
