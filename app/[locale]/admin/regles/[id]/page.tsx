import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { checkAdminPageAccess } from "@/lib/auth/session";
import { getRuleSet } from "@/lib/store/repository";
import { formatDate } from "@/lib/domain/money";
import { AccessDenied, Badge, PageHeader } from "@/components/ui";
import { RuleEditor } from "@/components/admin/rule-editor";
import { RuleActions } from "@/components/admin/rule-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).adminRules.editor };
}

export default async function RuleEditorPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const { allowed } = await checkAdminPageAccess(
    locale,
    "admin.rules",
    `/${locale}/admin/regles/${id}`,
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
  const rule = await getRuleSet(id);
  if (!rule) notFound();

  return (
    <>
      <Link href={`/${locale}/admin/regles`} className="link text-sm">
        ← {dict.adminRules.list}
      </Link>
      <PageHeader
        eyebrow={`${dict.adminRules.year} ${rule.year} · v${rule.version}`}
        title={dict.adminRules.editor}
        subtitle={`${dict.adminRules.source} : ${rule.source} · ${dict.adminRules.sourceDate} ${formatDate(rule.sourceDate, locale)}`}
        action={
          <Badge
            tone={
              rule.status === "published" ? "success" : rule.status === "draft" ? "warning" : "neutral"
            }
          >
            {dict.adminRules.statusLabels[rule.status]}
          </Badge>
        }
      />

      <div className="mb-5">
        <RuleActions locale={locale} dict={dict} id={rule.id} status={rule.status} />
      </div>

      <RuleEditor locale={locale} dict={dict} mode="edit" rule={rule} />
    </>
  );
}
