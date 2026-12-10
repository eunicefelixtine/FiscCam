import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { TAX_CENTERS } from "@/lib/data/knowledge";
import { Alert, Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).annuaire.title };
}

export default async function DirectoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ city?: string; type?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const { city = "all", type = "all" } = await searchParams;

  const cities = [...new Set(TAX_CENTERS.map((center) => center.city))].sort();
  const results = TAX_CENTERS.filter((center) => {
    const cityOk = city === "all" || center.city === city;
    const typeOk = type === "all" || center.type === type;
    return cityOk && typeOk;
  });

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="annuaire" />
      </div>
      <PageHeader
        eyebrow={dict.nav.annuaire}
        title={dict.annuaire.title}
        subtitle={dict.annuaire.subtitle}
      />

      <Alert tone="warning" title={dict.annuaire.notice} />

      <Card className="mt-5">
        <CardHeader
          title={dict.annuaire.title}
          subtitle={`${results.length} ${dict.annuaire.count}`}
          action={
            <form method="get" className="flex flex-wrap items-end gap-2">
              <div>
                <label className="field-label text-xs" htmlFor="city">
                  {dict.annuaire.city}
                </label>
                <select id="city" name="city" defaultValue={city} className="field-input py-1.5 text-xs">
                  <option value="all">{dict.annuaire.allCities}</option>
                  {cities.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label text-xs" htmlFor="type">
                  {dict.annuaire.type}
                </label>
                <select id="type" name="type" defaultValue={type} className="field-input py-1.5 text-xs">
                  <option value="all">{dict.annuaire.allTypes}</option>
                  <option value="centre_des_impots">{dict.annuaire.center}</option>
                  <option value="cga">{dict.annuaire.cga}</option>
                </select>
              </div>
              <button type="submit" className="btn-secondary px-3 py-2 text-xs">
                {dict.common.filter}
              </button>
            </form>
          }
        />

        {results.length === 0 ? (
          <EmptyState title={dict.annuaire.noResults} description={dict.annuaire.notice} />
        ) : (
          <ul className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
            {results.map((center) => (
              <li key={center.id} className="rounded-xl border border-line p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold text-ink">{center.name}</h2>
                  <Badge tone={center.type === "cga" ? "info" : "success"}>
                    {center.type === "cga" ? "CGA" : dict.annuaire.center}
                  </Badge>
                </div>
                <dl className="mt-3 space-y-1.5 text-xs text-ink-soft">
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-muted">{dict.annuaire.city}</dt>
                    <dd className="font-medium">{center.city}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-muted">{dict.annuaire.address}</dt>
                    <dd>{center.address}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-muted">{dict.annuaire.hours}</dt>
                    <dd>{locale === "fr" ? center.hoursFr : center.hoursEn}</dd>
                  </div>
                  {center.phone ? (
                    <div className="flex gap-2">
                      <dt className="w-20 shrink-0 text-muted">{dict.annuaire.phone}</dt>
                      <dd>
                        <a className="link" href={`tel:${center.phone.replace(/\s/g, "")}`}>
                          {center.phone}
                        </a>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
