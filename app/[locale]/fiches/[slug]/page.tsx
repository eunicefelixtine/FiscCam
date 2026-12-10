import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getTaxSheet } from "@/lib/data/tax-sheets";
import { GUIDES } from "@/lib/data/knowledge";
import { Alert, Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { Icon } from "@/components/ui/icon";
import { formatDate } from "@/lib/domain/money";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const sheet = getTaxSheet(slug);
  if (!sheet) return {};
  return { title: locale === "fr" ? sheet.titleFr : sheet.titleEn };
}

export default async function TaxSheetDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const sheet = getTaxSheet(slug);
  if (!sheet) notFound();

  const sections = [
    { title: dict.taxSheets.who, body: locale === "fr" ? sheet.whoFr : sheet.whoEn },
    { title: dict.taxSheets.when, body: locale === "fr" ? sheet.whenFr : sheet.whenEn },
    { title: dict.taxSheets.howMuch, body: locale === "fr" ? sheet.howMuchFr : sheet.howMuchEn },
    { title: dict.taxSheets.howToPay, body: locale === "fr" ? sheet.howToPayFr : sheet.howToPayEn },
    { title: dict.taxSheets.penalties, body: locale === "fr" ? sheet.penaltiesNoteFr : sheet.penaltiesNoteEn },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={dict.taxSheets.title}
        title={locale === "fr" ? sheet.titleFr : sheet.titleEn}
        subtitle={locale === "fr" ? sheet.summaryFr : sheet.summaryEn}
        action={
          <div className="flex flex-wrap gap-2">
            {sheet.showSimulatorLink ? (
              <Link href={`/${locale}/simulateur`} className="btn-primary">
                {dict.taxSheets.openSimulator}
              </Link>
            ) : null}
            <Link href={`/${locale}/fiches`} className="btn-secondary">
              <Icon name="arrow-left" className="size-4" />
              {dict.taxSheets.backToList}
            </Link>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="success">{dict.aide.validated}</Badge>
        <span className="text-xs text-muted">
          {dict.taxSheets.validatedOn} {formatDate(sheet.validatedDate, locale)}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <Card key={section.title} className="card-pad">
            <h2 className="text-sm font-semibold text-primary-dark">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{section.body}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title={dict.aide.sources} />
        <div className="card-pad space-y-3">
          <ul className="list-disc space-y-1 pl-5 text-sm text-ink-soft">
            {sheet.sources.map((src) => (
              <li key={src}>{src}</li>
            ))}
          </ul>
          {sheet.relatedGuideSlugs.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="text-xs font-semibold text-muted">{dict.taxSheets.relatedGuides} :</span>
              {sheet.relatedGuideSlugs.map((guideSlug) => {
                const guide = GUIDES.find((g) => g.slug === guideSlug);
                if (!guide) return null;
                return (
                  <Link
                    key={guideSlug}
                    href={`/${locale}/aide/${guideSlug}`}
                    className="btn-secondary px-3 py-1 text-xs"
                  >
                    {locale === "fr" ? guide.titleFr : guide.titleEn}
                  </Link>
                );
              })}
            </div>
          ) : null}
        </div>
      </Card>

      <Alert tone="warning">{dict.disclaimer.text}</Alert>
    </div>
  );
}
