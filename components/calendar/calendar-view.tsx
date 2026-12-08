"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  markNotificationReadAction,
  runRemindersNowAction,
} from "@/app/actions/obligations";
import { Alert, Badge, Card, CardHeader, EmptyState } from "@/components/ui";
import { STATUS_TONE } from "@/components/obligations/obligations-panel";
import { filterObligations } from "@/lib/domain/obligations";
import { formatDate, formatMoney } from "@/lib/domain/money";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type {
  Establishment,
  ObligationWithStatus,
  ReminderDispatchRecord,
  TaxObligationType,
  UserNotification,
} from "@/lib/domain/types";

export function CalendarView({
  locale,
  dict,
  obligations,
  establishments,
  notifications,
  reminderLogs,
  initialMonth,
  initialSimDate,
}: {
  locale: Locale;
  dict: Dictionary;
  obligations: ObligationWithStatus[];
  establishments: Establishment[];
  notifications: UserNotification[];
  reminderLogs: ReminderDispatchRecord[];
  initialMonth: string;
  initialSimDate: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [month, setMonth] = useState(initialMonth);
  const [taxType, setTaxType] = useState<TaxObligationType | "all">("all");
  const [estFilter, setEstFilter] = useState("all");
  const [simDate, setSimDate] = useState(initialSimDate);
  const [runReport, setRunReport] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const monthItems = useMemo(
    () =>
      filterObligations(obligations, {
        month,
        taxType,
        establishmentId: estFilter,
      }),
    [obligations, month, taxType, estFilter],
  );

  // Construire les cases du calendrier mensuel
  const calendarDays = useMemo(() => {
    const [yStr, mStr] = month.split("-");
    const year = Number(yStr) || 2026;
    const m = (Number(mStr) || 12) - 1;
    const first = new Date(Date.UTC(year, m, 1));
    const daysInMonth = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    const startOffset = (first.getUTCDay() + 6) % 7; // Lundi = 0

    const byDay = new Map<number, ObligationWithStatus[]>();
    for (const item of monthItems) {
      const day = Number(item.dueDate.slice(8, 10));
      byDay.set(day, [...(byDay.get(day) ?? []), item]);
    }

    return { startOffset, daysInMonth, byDay };
  }, [month, monthItems]);

  function handleRunReminders(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setRunReport(null);
    startTransition(async () => {
      const res = await runRemindersNowAction(simDate);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setRunReport(
        locale === "fr"
          ? `Exécution (${res.data.asOfDate}) : ${res.data.candidatesCount} rappel(s) éligible(s), ${res.data.sent} envoyé(s), ${res.data.failed} échec(s).`
          : `Run (${res.data.asOfDate}): ${res.data.candidatesCount} eligible, ${res.data.sent} sent, ${res.data.failed} failed.`,
      );
      router.refresh();
    });
  }

  function handleMarkRead(id: string) {
    startTransition(async () => {
      await markNotificationReadAction(id);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <Card className="card-pad">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="cal-month" className="field-label">
              {dict.calendar.monthLabel}
            </label>
            <input
              id="cal-month"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="cal-type" className="field-label">
              {dict.obligations.filterType}
            </label>
            <select
              id="cal-type"
              value={taxType}
              onChange={(e) => setTaxType(e.target.value as TaxObligationType | "all")}
              className="field-input"
            >
              <option value="all">{dict.common.all}</option>
              <option value="IGS">IGS</option>
              <option value="PATENTE">{locale === "fr" ? "Patente" : "Business licence"}</option>
              <option value="REEL_SIMPLIFIE_ACOMPTE">
                {locale === "fr" ? "Réel simplifié" : "Simplified actual"}
              </option>
              <option value="TAXE_COMMUNALE">
                {locale === "fr" ? "Taxe communale" : "Municipal tax"}
              </option>
              <option value="REEL_MENSUEL">
                {locale === "fr" ? "Mensuelle" : "Monthly"}
              </option>
            </select>
          </div>
          <div>
            <label htmlFor="cal-est" className="field-label">
              {dict.obligations.filterEst}
            </label>
            <select
              id="cal-est"
              value={estFilter}
              onChange={(e) => setEstFilter(e.target.value)}
              className="field-input"
            >
              <option value="all">{dict.obligations.allEstablishments}</option>
              {establishments.map((est) => (
                <option key={est.id} value={est.id}>
                  {est.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 hidden grid-cols-7 gap-2 md:grid">
          {(locale === "fr"
            ? ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]
            : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
          ).map((dayName) => (
            <div key={dayName} className="px-2 text-xs font-semibold uppercase text-muted">
              {dayName}
            </div>
          ))}

          {Array.from({ length: calendarDays.startOffset }).map((_, idx) => (
            <div key={`pad-${idx}`} className="min-h-20 rounded-xl bg-canvas/40" />
          ))}

          {Array.from({ length: calendarDays.daysInMonth }, (_, idx) => {
            const day = idx + 1;
            const items = calendarDays.byDay.get(day) ?? [];
            return (
              <div
                key={day}
                className="min-h-20 rounded-xl border border-line bg-surface p-2 text-xs"
              >
                <p className="font-semibold text-ink">{day}</p>
                <div className="mt-1 space-y-1">
                  {items.map((item) => (
                    <Link
                      key={item.id}
                      href={`/${locale}/obligations/${item.id}`}
                      className="block truncate rounded-md bg-primary-soft px-1.5 py-0.5 text-[11px] font-medium text-primary-dark hover:underline"
                      title={locale === "fr" ? item.titleFr : item.titleEn}
                    >
                      {locale === "fr" ? item.titleFr : item.titleEn}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5">
          {monthItems.length === 0 ? (
            <EmptyState title={dict.calendar.noDeadlinesMonth} />
          ) : (
            <ul className="divide-y divide-line">
              {monthItems.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <Link href={`/${locale}/obligations/${item.id}`} className="font-semibold text-ink hover:underline">
                      {locale === "fr" ? item.titleFr : item.titleEn}
                    </Link>
                    <p className="text-xs text-muted">
                      {formatDate(item.dueDate, locale)} · {formatMoney(item.remainingAmount, locale)}
                    </p>
                  </div>
                  <Badge tone={STATUS_TONE[item.status]}>
                    {dict.obligations.statuses[item.status]}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={dict.calendar.runRemindersTitle}
            subtitle="J-7 · J-3 · J-1 · J+1"
          />
          <div className="card-pad space-y-4">
            {error ? <Alert tone="danger">{error}</Alert> : null}
            {runReport ? <Alert tone="success">{runReport}</Alert> : null}

            <form onSubmit={handleRunReminders} className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="sim-date" className="field-label">
                  {dict.calendar.simDateLabel}
                </label>
                <input
                  id="sim-date"
                  type="date"
                  value={simDate}
                  onChange={(e) => setSimDate(e.target.value)}
                  className="field-input"
                />
              </div>
              <button type="submit" disabled={pending} className="btn-primary text-xs">
                {pending ? dict.calendar.running : dict.calendar.runNow}
              </button>
            </form>

            <div className="border-t border-line pt-4">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                {dict.calendar.logsTitle} ({reminderLogs.length})
              </h3>
              {reminderLogs.length === 0 ? (
                <p className="text-xs text-muted">{dict.calendar.logsEmpty}</p>
              ) : (
                <ul className="max-h-64 space-y-2 overflow-y-auto">
                  {reminderLogs.map((log) => (
                    <li key={log.id} className="rounded-xl border border-line bg-canvas/40 p-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={log.status === "sent" ? "success" : "danger"}>
                          {log.tier} · {log.channel.toUpperCase()}
                        </Badge>
                        <span className="font-mono text-[10px] text-muted">{log.provider}</span>
                      </div>
                      <p className="mt-1 text-ink-soft">
                        {locale === "fr" ? log.messageFr : log.messageEn}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title={dict.calendar.inboxTitle} subtitle={`${notifications.length}`} />
          {notifications.length === 0 ? (
            <EmptyState title={dict.calendar.inboxEmpty} />
          ) : (
            <ul className="divide-y divide-line">
              {notifications.map((notif) => (
                <li key={notif.id} className="flex items-start justify-between gap-3 px-5 py-3 text-sm sm:px-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-ink">
                        {locale === "fr" ? notif.titleFr : notif.titleEn}
                      </p>
                      <Badge tone={notif.readAt ? "neutral" : "info"}>
                        {notif.kind}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-soft">
                      {locale === "fr" ? notif.bodyFr : notif.bodyEn}
                    </p>
                    <p className="mt-1 text-[11px] text-muted">
                      {formatDate(notif.createdAt, locale)}
                    </p>
                  </div>
                  {!notif.readAt ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => handleMarkRead(notif.id)}
                      className="btn-secondary px-2.5 py-1 text-[11px]"
                    >
                      {dict.calendar.markRead}
                    </button>
                  ) : (
                    <span className="text-xs text-muted">{dict.calendar.read}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
