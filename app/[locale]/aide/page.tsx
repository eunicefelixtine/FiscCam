import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { GUIDES, KNOWLEDGE_BASE } from "@/lib/data/knowledge";
import { Alert, Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { Icon } from "@/components/ui/icon";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).aide.title };
}

export default async function HelpPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const { q } = await searchParams;
  const query = (q ?? "").toLowerCase().trim();

  const entries = KNOWLEDGE_BASE.filter((entry) => entry.validated).filter((entry) => {
    if (!query) return true;
    return [entry.questionFr, entry.questionEn, entry.answerFr, entry.answerEn, entry.keywords.join(" ")]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="aide" />
      </div>
      <PageHeader eyebrow={dict.nav.aide} title={dict.aide.title} subtitle={dict.aide.subtitle} />

      <Alert tone="info" title={dict.aide.warning} />

      <Card className="mt-5">
        <CardHeader
          title={dict.aide.faq}
          subtitle={`${entries.length} ${locale === "fr" ? "fiche(s)" : "entry(ies)"}`}
          action={
            <form method="get" className="flex items-center gap-2">
              <label className="sr-only" htmlFor="q">
                {dict.aide.search}
              </label>
              <input
                id="q"
                name="q"
                defaultValue={q ?? ""}
                placeholder={dict.aide.search}
                className="field-input py-1.5 text-xs"
              />
              <button type="submit" className="btn-secondary px-3 py-2 text-xs">
                {dict.common.search}
              </button>
            </form>
          }
        />
        {entries.length === 0 ? (
          <EmptyState title={dict.aide.noResults} description={dict.aide.warning} />
        ) : (
          <div className="divide-y divide-line">
            {entries.map((entry) => (
              <details key={entry.id} className="group px-5 py-4 sm:px-6">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 text-sm font-semibold text-ink">
                  <span>{locale === "fr" ? entry.questionFr : entry.questionEn}</span>
                  <span className="flex items-center gap-2">
                    <Badge tone="neutral">{dict.aide.categories[entry.category]}</Badge>
                    <Badge tone="success">{dict.aide.validated}</Badge>
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                  {locale === "fr" ? entry.answerFr : entry.answerEn}
                </p>
                <p className="mt-2 text-xs text-muted">
                  {dict.aide.sources} : {entry.sources.join(" · ")}
                </p>
              </details>
            ))}
          </div>
        )}
      </Card>

      <section className="mt-6">
        <h2 className="mb-3 text-lg font-semibold">{dict.aide.guides}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {GUIDES.map((guide) => (
            <Link key={guide.slug} href={`/${locale}/aide/${guide.slug}`} className="card card-pad group">
              <h3 className="font-semibold text-ink">
                {locale === "fr" ? guide.titleFr : guide.titleEn}
              </h3>
              <p className="mt-1 text-sm text-muted">
                {locale === "fr" ? guide.summaryFr : guide.summaryEn}
              </p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                {dict.aide.readGuide} · {guide.steps.length} {dict.aide.steps.toLowerCase()}
                <Icon name="arrow-right" className="size-3.5" />
              </p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
