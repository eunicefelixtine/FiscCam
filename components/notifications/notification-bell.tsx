"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

const BellIcon = ({ className = "" }: { className?: string }) => (
  <svg
    className={`w-5 h-5 ${className}`}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
  </svg>
);

const XIcon = ({ className = "" }: { className?: string }) => (
  <svg
    className={`w-4 h-4 ${className}`}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

interface UserNotification {
  id: string;
  userId: string;
  kind: "reminder" | "broadcast" | "system";
  titleFr: string;
  titleEn: string;
  bodyFr: string;
  bodyEn: string;
  channel: string;
  readAt?: string;
  relatedObligationId?: string;
  broadcastId?: string;
  createdAt: string;
}

export function NotificationBell({
  locale,
  dict,
  userId,
}: {
  locale: string;
  dict: Record<string, any>;
  userId: string;
}) {
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications ?? []);
        setUnreadCount((data.notifications ?? []).filter((n: UserNotification) => !n.readAt).length);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((curr) =>
        curr.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // Ignore errors
    }
  };

  if (loading) {
    return (
      <button className="btn-ghost p-2 text-ink-soft" disabled aria-label="Chargement…">
        <BellIcon />
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative btn-ghost p-2 text-ink-soft hover:text-primary-dark"
        aria-label={locale === "fr" ? "Notifications" : "Notifications"}
      >
        {unreadCount > 0 ? <BellIcon className="text-danger" /> : <BellIcon />}
        {unreadCount > 0 ? (
          <span className="absolute top-0 right-0 size-2.5 rounded-full bg-danger text-white text-[10px]">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-line bg-surface shadow-xl z-50">
          <div className="px-4 py-3 border-b border-line flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink">
              {locale === "fr" ? "Notifications" : "Notifications"}
            </h3>
            <button
              onClick={() => setOpen(false)}
              className="text-xs text-ink-soft hover:text-danger"
            >
              <XIcon />
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <p className="text-sm text-muted">
                  {locale === "fr" ? "Aucune notification" : "No notifications"}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    onClick={() => {
                      if (!n.readAt) markRead(n.id);
                      setOpen(false);
                    }}
                    className="px-4 py-3 cursor-pointer hover:bg-canvas group transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-ink truncate">
                          {locale === "fr" ? n.titleFr : n.titleEn}
                        </p>
                        <p className="text-xs text-muted truncate mt-0.5">
                          {locale === "fr" ? n.bodyFr : n.bodyEn}
                        </p>
                        <p className="text-[10px] text-muted mt-1">
                          {new Date(n.createdAt).toLocaleDateString(
                            locale === "fr" ? "fr-FR" : "en-GB",
                          )}
                          {!n.readAt ? ` · ${locale === "fr" ? "non lu" : "unread"}` : ""}
                        </p>
                      </div>
                      {!n.readAt ? (
                        <div className="size-1.5 rounded-full bg-primary"></div>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="px-4 py-2 border-t border-line text-center">
            <Link
              href={`/${locale}/notifications`}
              className="text-xs font-medium text-primary hover:text-primary-dark"
            >
              {locale === "fr" ? "Voir toutes les notifications" : "See all notifications"}
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default NotificationBell;