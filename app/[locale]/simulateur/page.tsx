import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { listAvailableYears, listRuleSets } from "@/lib/store/repository";
import { PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { TaxSimulator } from "@/components/simulator/tax-simulator";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).simulateur.title };
}

export default async function SimulatorPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const [ruleSets, availableYears] = await Promise.all([listRuleSets(), listAvailableYears()]);
  const years = availableYears.filter((year) =>
    ruleSets.some((rules) => rules.year === year && rules.status === "published"),
  );
  const usableRuleSets = ruleSets.filter((rules) => rules.status === "published");

  return (
      <>
        <div className="mx-auto max-w-md mb-8">
          <Illustration illustration="simulateur" />
        </div>
        <PageHeader
        eyebrow={dict.nav.simulateur}
        title={dict.simulateur.title}
        subtitle={dict.simulateur.subtitle}
      />
      {years.length === 0 ? (
        <p className="text-sm text-muted">{dict.home.noRules}</p>
      ) : (
        <TaxSimulator locale={locale} dict={dict} ruleSets={usableRuleSets} years={years} />
      )}
    </>
  );
}
