import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { GUIDES } from "@/lib/data/knowledge";
import { Alert, Card, CardHeader, PageHeader } from "@/components/ui";

export function generateStaticParams() {
  return GUIDES.flatMap((guide) => [
    { locale: "fr", slug: guide.slug },
    { locale: "en", slug: guide.slug },
  ]);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const guide = GUIDES.find((item) => item.slug === slug);
  return { title: guide ? (locale === "fr" ? guide.titleFr : guide.titleEn) : "Guide" };
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const guide = GUIDES.find((item) => item.slug === slug);
  if (!guide) notFound();

  return (
    <>
      <Link href={`/${locale}/aide`} className="link text-sm">
        ← {dict.aide.backToHelp}
      </Link>
      <PageHeader
        eyebrow={dict.aide.guides}
        title={locale === "fr" ? guide.titleFr : guide.titleEn}
        subtitle={locale === "fr" ? guide.summaryFr : guide.summaryEn}
      />

      <Card>
        <CardHeader title={dict.aide.steps} subtitle={`${guide.steps.length} ${dict.aide.steps.toLowerCase()}`} />
        <ol className="card-pad space-y-4">
          {guide.steps.map((step, index) => (
            <li key={index} className="flex gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary-dark">
                {index + 1}
              </span>
              <p className="pt-1 text-sm leading-relaxed text-ink-soft">
                {locale === "fr" ? step.fr : step.en}
              </p>
            </li>
          ))}
        </ol>
      </Card>

      <div className="mt-5 space-y-3">
        <Alert tone="warning" title={dict.disclaimer.badge}>
          {dict.aide.warning}
        </Alert>
        <p className="text-xs text-muted">
          {dict.aide.sources} : {guide.sources.join(" · ")}
        </p>
      </div>
    </>
  );
}
