"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { sendBroadcastAction } from "@/app/actions/admin-accounts";
import { Alert, Badge, Card, CardHeader, EmptyState } from "@/components/ui";
import { resolveBroadcastRecipients } from "@/lib/domain/reminders";
import { formatDate } from "@/lib/domain/money";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getRegimeLabel } from "@/lib/i18n/dictionaries";
import type {
  AccountUser,
  BroadcastMessage,
  BroadcastTarget,
  Regime,
  UserStatus,
} from "@/lib/domain/types";

export function BroadcastPanel({
  locale,
  dict,
  accounts,
  broadcasts,
}: {
  locale: Locale;
  dict: Dictionary;
  accounts: AccountUser[];
  broadcasts: BroadcastMessage[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [channels, setChannels] = useState<("in_app" | "sms" | "push")[]>(["in_app", "sms"]);
  const [scope, setScope] = useState<BroadcastTarget["scope"]>("all");
  const [regime, setRegime] = useState<Regime>("IGS");
  const [city, setCity] = useState("Douala");
  const [status, setStatus] = useState<UserStatus>("active");
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const cities = useMemo(
    () => [...new Set(accounts.map((a) => a.city).filter(Boolean))].sort(),
    [accounts],
  );

  const target: BroadcastTarget = useMemo(
    () => ({
      scope,
      regime: scope === "regime" ? regime : undefined,
      city: scope === "city" ? city : undefined,
      status: scope === "status" ? status : undefined,
    }),
    [scope, regime, city, status],
  );

  const estimatedRecipients = useMemo(
    () => resolveBroadcastRecipients(accounts, target),
    [accounts, target],
  );

  function toggleChannel(ch: "in_app" | "sms" | "push") {
    setChannels((prev) =>
      prev.includes(ch) ? prev.filter((item) => item !== ch) : [...prev, ch],
    );
  }

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await sendBroadcastAction({
        title,
        body,
        channels,
        target,
      });
      if (!res.ok) {
        setFeedback({ tone: "danger", text: Object.values(res.errors)[0]?.[0] ?? res.message });
        return;
      }
      setTitle("");
      setBody("");
      setFeedback({
        tone: "success",
        text:
          locale === "fr"
            ? `Diffusion envoyée à ${res.data.recipientCount} compte(s) (${res.data.sentCount} envoi(s) réussi(s)).`
            : `Broadcast sent to ${res.data.recipientCount} account(s) (${res.data.sentCount} deliveries succeeded).`,
      });
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
      <Card>
        <CardHeader title={dict.adminMessages.title} subtitle={dict.adminMessages.subtitle} />
        <form onSubmit={handleSend} className="card-pad space-y-4">
          {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}

          <div>
            <label htmlFor="bc-title" className="field-label">
              {dict.adminMessages.msgTitle}
            </label>
            <input
              id="bc-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Rappel échéance IGS 30 avril"
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="bc-body" className="field-label">
              {dict.adminMessages.msgBody}
            </label>
            <textarea
              id="bc-body"
              rows={4}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Votre message aux commerçants…"
              className="field-input"
            />
          </div>

          <div>
            <p className="field-label">{dict.adminMessages.channels}</p>
            <div className="flex flex-wrap gap-3">
              {(["in_app", "sms", "push"] as const).map((ch) => (
                <label
                  key={ch}
                  className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-xs font-medium"
                >
                  <input
                    type="checkbox"
                    checked={channels.includes(ch)}
                    onChange={() => toggleChannel(ch)}
                    className="size-4 accent-primary"
                  />
                  <span className="uppercase">{ch === "in_app" ? "Notification" : ch}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="bc-scope" className="field-label">
                {dict.adminMessages.targetScope}
              </label>
              <select
                id="bc-scope"
                value={scope}
                onChange={(e) => setScope(e.target.value as BroadcastTarget["scope"])}
                className="field-input"
              >
                <option value="all">{dict.adminMessages.scopes.all}</option>
                <option value="regime">{dict.adminMessages.scopes.regime}</option>
                <option value="city">{dict.adminMessages.scopes.city}</option>
                <option value="status">{dict.adminMessages.scopes.status}</option>
              </select>
            </div>

            {scope === "regime" ? (
              <div>
                <label htmlFor="bc-regime" className="field-label">
                  {dict.profile.regime}
                </label>
                <select
                  id="bc-regime"
                  value={regime}
                  onChange={(e) => setRegime(e.target.value as Regime)}
                  className="field-input"
                >
                  <option value="IGS">{getRegimeLabel(locale, "IGS")}</option>
                  <option value="REEL_SIMPLIFIE">{getRegimeLabel(locale, "REEL_SIMPLIFIE")}</option>
                  <option value="REEL">{getRegimeLabel(locale, "REEL")}</option>
                </select>
              </div>
            ) : null}

            {scope === "city" ? (
              <div>
                <label htmlFor="bc-city" className="field-label">
                  {dict.profile.city}
                </label>
                <select
                  id="bc-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="field-input"
                >
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {scope === "status" ? (
              <div>
                <label htmlFor="bc-status" className="field-label">
                  {dict.common.status}
                </label>
                <select
                  id="bc-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as UserStatus)}
                  className="field-input"
                >
                  <option value="active">{dict.adminAccounts.statusActive}</option>
                  <option value="suspended">{dict.adminAccounts.statusSuspended}</option>
                </select>
              </div>
            ) : null}
          </div>

          <Alert tone="info">
            {dict.adminMessages.estimatedRecipients} :{" "}
            <strong>{estimatedRecipients.length}</strong>
          </Alert>

          <button
            type="submit"
            disabled={pending || channels.length === 0 || estimatedRecipients.length === 0}
            className="btn-primary"
          >
            {dict.adminMessages.sendBtn}
          </button>
        </form>
      </Card>

      <Card>
        <CardHeader title={dict.adminMessages.historyTitle} subtitle={`${broadcasts.length}`} />
        {broadcasts.length === 0 ? (
          <EmptyState title={dict.adminMessages.historyEmpty} />
        ) : (
          <ul className="divide-y divide-line">
            {broadcasts.map((bc) => (
              <li key={bc.id} className="px-5 py-4 text-sm sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">{bc.title}</p>
                  <Badge tone="success">
                    {bc.recipientCount} {locale === "fr" ? "dest." : "recip."}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-ink-soft">{bc.body}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                  <span>
                    {bc.channels.join(", ").toUpperCase()} · {bc.createdBy}
                  </span>
                  <time>{formatDate(bc.createdAt, locale)}</time>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
