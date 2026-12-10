import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { requirePageSession } from "@/lib/auth/session";
import { listUserNotifications, markNotificationRead } from "@/lib/store/repository";
import { EmptyState, PageHeader } from "@/components/ui";
import { NotificationBell } from "@/components/notifications/notification-bell";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).notifications.title };
}

export default async function NotificationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const sessionCtx = await requirePageSession(locale, `/${locale}/notifications`);
  const userId = sessionCtx.user.id;

  const notifications = await listUserNotifications(userId, 50);

  return (
    <div className="space-y-6">
      <div className="mx-auto max-w-md mb-8">
        <NotificationBell locale={locale} dict={dict} userId={userId} />
      </div>
      <PageHeader
        eyebrow={dict.nav.notifications}
        title={dict.notifications.title}
        subtitle={dict.notifications.subtitle}
      />

      {notifications.length === 0 ? (
        <EmptyState
          title={dict.notifications.emptyTitle}
          description={dict.notifications.emptyDescription}
        />
      ) : (
        <ul className="divide-y divide-line">
          {notifications.map((n) => (
            <li
              key={n.id}
              onClick={() => void markNotificationRead(userId, n.id)}
              className="cursor-pointer hover:bg-canvas transition-colors"
            >
              <div className="px-4 py-4">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="text-sm font-semibold text-ink truncate">
                    {locale === "fr" ? n.titleFr : n.titleEn}
                  </h4>
                  {!n.readAt && (
                    <span className="size-1.5 rounded-full bg-primary"></span>
                  )}
                </div>
                <p className="text-sm text-ink-soft mb-2">
                  {locale === "fr" ? n.bodyFr : n.bodyEn}
                </p>
                <div className="flex items-center gap-3">
                  <p className="text-[11px] text-muted">
                    {new Date(n.createdAt).toLocaleDateString(
                      locale === "fr" ? "fr-FR" : "en-GB",
                    )}
                  </p>
                  <span
                    className={`text-[11px] font-medium ${
                      n.readAt
                        ? "text-success"
                        : "text-muted"
                    }`}
                  >
                    {n.readAt
                      ? locale === "fr"
                        ? "Lu"
                        : "Read"
                      : locale === "fr"
                        ? "Non lu"
                        : "Unread"}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
