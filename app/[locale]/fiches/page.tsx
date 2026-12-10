import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { TAX_SHEETS } from "@/lib/data/tax-sheets";
import { Alert, Badge, Card, PageHeader } from "@/components/ui";
import { Icon } from "@/components/ui/icon";
import { formatDate } from "@/lib/domain/money";
import { Illustration } from "@/components/illustrations";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).taxSheets.title };
}

export default async function TaxSheetsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="space-y-6">
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="fiches" />
      </div>
      <PageHeader
        eyebrow={dict.nav.mySpace}
        title={dict.taxSheets.title}
        subtitle={dict.taxSheets.subtitle}
      />

      <Alert tone="info">{dict.aide.warning}</Alert>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TAX_SHEETS.map((sheet) => (
          <Link
            key={sheet.slug}
            href={`/${locale}/fiches/${sheet.slug}`}
            className="card flex flex-col justify-between gap-4 p-5 transition-transform hover:-translate-y-0.5"
          >
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <Badge tone="success">{dict.aide.validated}</Badge>
                <span className="text-[11px] text-muted">
                  {formatDate(sheet.validatedDate, locale)}
                </span>
              </div>
              <h2 className="text-base font-semibold text-ink">
                {locale === "fr" ? sheet.titleFr : sheet.titleEn}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {locale === "fr" ? sheet.summaryFr : sheet.summaryEn}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
              {dict.home.open}
              <Icon name="arrow-right" className="size-4" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
