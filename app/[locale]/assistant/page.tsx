import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { Assistant } from "@/components/assistant/assistant";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).assistant.title };
}

export default async function AssistantPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="assistant" />
      </div>
      <PageHeader
        eyebrow={dict.nav.assistant}
        title={dict.assistant.title}
        subtitle={dict.assistant.subtitle}
      />
      <Assistant locale={locale} dict={dict} />
    </>
  );
}
