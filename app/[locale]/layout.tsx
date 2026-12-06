import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getCurrentSession } from "@/lib/auth/session";
import { AppShell } from "@/components/shell/app-shell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return {
    title: { default: dict.meta.appName, template: `%s · ${dict.meta.appName}` },
    description: dict.meta.description,
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const sessionCtx = await getCurrentSession();
  const sessionSummary = sessionCtx
    ? {
        userId: sessionCtx.user.id,
        fullName: sessionCtx.user.fullName,
        phone: sessionCtx.user.phone,
        role: sessionCtx.effectiveRole,
        merchantName: sessionCtx.merchant?.name,
      }
    : null;

  return (
    <AppShell locale={locale} dict={dict} session={sessionSummary}>
      {children}
    </AppShell>
  );
}
