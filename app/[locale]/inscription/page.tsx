import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getCurrentSession, sanitizeNextPath } from "@/lib/auth/session";
import { PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { OtpRegisterForm } from "@/components/auth/otp-register-form";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).register.title };
}

export default async function InscriptionPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const query = await searchParams;
  const nextPath = sanitizeNextPath(locale, query.next);

  const sessionCtx = await getCurrentSession();
  if (sessionCtx) {
    redirect(sessionCtx.effectiveRole === "ADMIN" ? `/${locale}/admin/comptes` : `/${locale}/profil`);
  }

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="inscription" />
      </div>
      <PageHeader
        eyebrow={dict.nav.mySpace}
        title={dict.register.title}
        subtitle={dict.register.subtitle}
      />
      <OtpRegisterForm locale={locale} dict={dict} nextPath={nextPath} />
    </>
  );
}
