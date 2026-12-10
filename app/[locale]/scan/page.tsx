import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { requirePageSession } from "@/lib/auth/session";
import { PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { ScanForm } from "@/components/scan/scan-form";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).scan.title };
}

export default async function ScanPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePageSession(locale, `/${locale}/scan`);
  const dict = getDictionary(locale);

  return (
    <>
        <div className="mx-auto max-w-md mb-8">
          <Illustration illustration="scan" />
        </div>
        <PageHeader eyebrow={dict.nav.scan} title={dict.scan.title} subtitle={dict.scan.subtitle} />
      <ScanForm locale={locale} dict={dict} />
    </>
  );
}
