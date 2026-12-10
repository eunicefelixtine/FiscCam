import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { requirePageSession } from "@/lib/auth/session";
import {
  getMerchantBundle,
  listObligationsWithStatus,
  listReminderLogs,
  listUserNotifications,
} from "@/lib/store/repository";
import { PageHeader } from "@/components/ui";
import { CalendarView } from "@/components/calendar/calendar-view";
import { Illustration } from "@/components/illustrations";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).calendar.title };
}

export default async function CalendrierPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const sessionCtx = await requirePageSession(locale, `/${locale}/calendrier`);
  const merchantId = sessionCtx.merchant?.id ?? "m1";
  const userId = sessionCtx.user.id;

  const [bundle, obligations, reminderLogs, notifications] = await Promise.all([
    getMerchantBundle(merchantId),
    listObligationsWithStatus(merchantId),
    listReminderLogs(merchantId),
    listUserNotifications(userId),
  ]);

  const now = new Date();
  const initialMonth = now.toISOString().slice(0, 7);
  const initialSimDate = now.toISOString().slice(0, 10);

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="calendrier" />
      </div>
      <PageHeader
        eyebrow={dict.nav.mySpace}
        title={dict.calendar.title}
        subtitle={dict.calendar.subtitle}
      />
      <CalendarView
        locale={locale}
        dict={dict}
        obligations={obligations}
        establishments={bundle?.establishments ?? []}
        notifications={notifications}
        reminderLogs={reminderLogs}
        initialMonth={initialMonth}
        initialSimDate={initialSimDate}
      />
    </>
  );
}
