import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { checkAdminPageAccess } from "@/lib/auth/session";
import { getRuleSet, listRuleSets } from "@/lib/store/repository";
import { AccessDenied, PageHeader } from "@/components/ui";
import { RuleEditor } from "@/components/admin/rule-editor";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).adminRules.newVersion };
}

export default async function NewRuleVersionPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ base?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const { allowed } = await checkAdminPageAccess(
    locale,
    "admin.rules",
    `/${locale}/admin/regles/nouvelle`,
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
  const { base: baseId } = await searchParams;

  const base = baseId
    ? await getRuleSet(baseId)
    : ((await listRuleSets())[0] ?? null);

  return (
    <>
      <Link href={`/${locale}/admin/regles`} className="link text-sm">
        ← {dict.adminRules.list}
      </Link>
      <PageHeader
        eyebrow={dict.nav.admin}
        title={dict.adminRules.newVersion}
        subtitle={dict.adminRules.subtitle}
      />
      <RuleEditor locale={locale} dict={dict} mode="create" rule={null} base={base} />
    </>
  );
}
