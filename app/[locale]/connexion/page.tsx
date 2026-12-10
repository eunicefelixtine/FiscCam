import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getCurrentSession, sanitizeNextPath } from "@/lib/auth/session";
import { listAccounts } from "@/lib/store/repository";
import { PageHeader } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { OtpLoginForm } from "@/components/auth/otp-login-form";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).auth.title };
}

export default async function ConnexionPage({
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

  const [sessionCtx, accounts] = await Promise.all([
    getCurrentSession(),
    listAccounts(),
  ]);

  const demoIds = new Set(["u1", "u2", "u3", "u99"]);
  const demoAccounts = accounts
    .filter((acc) => demoIds.has(acc.id))
    .map((acc) => ({
      id: acc.id,
      fullName: acc.fullName,
      phone: acc.phone,
      role: acc.role,
      city: acc.city,
    }));

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="connexion" />
      </div>
      <PageHeader
        eyebrow={dict.nav.mySpace}
        title={dict.auth.title}
        subtitle={dict.auth.subtitle}
      />
      <OtpLoginForm
        locale={locale}
        dict={dict}
        nextPath={nextPath}
        currentSession={
          sessionCtx
            ? {
                fullName: sessionCtx.user.fullName,
                phone: sessionCtx.user.phone,
                role: sessionCtx.effectiveRole,
              }
            : null
        }
        demoAccounts={demoAccounts}
      />
    </>
  );
}
