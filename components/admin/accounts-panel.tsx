"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleAccountStatusAction } from "@/app/actions/admin-accounts";
import { Alert, Badge, Card, CardHeader, EmptyState } from "@/components/ui";
import { getRoleLabel } from "@/lib/domain/accounts";
import { formatDate } from "@/lib/domain/money";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getRegimeLabel } from "@/lib/i18n/dictionaries";
import type { AccountUser, AuditLog } from "@/lib/domain/types";

export function AccountsPanel({
  locale,
  dict,
  accounts,
  auditLogs,
}: {
  locale: Locale;
  dict: Dictionary;
  accounts: AccountUser[];
  auditLogs: AuditLog[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (statusFilter !== "all" && acc.status !== statusFilter) return false;
      if (!q) return true;
      return `${acc.fullName} ${acc.phone} ${acc.city}`.toLowerCase().includes(q);
    });
  }, [accounts, query, statusFilter]);

  function handleToggle(user: AccountUser) {
    setFeedback(null);
    const nextStatus = user.status === "active" ? "suspended" : "active";
    startTransition(async () => {
      const res = await toggleAccountStatusAction({
        userId: user.id,
        status: nextStatus,
        reason: nextStatus === "suspended" ? reasons[user.id] || undefined : undefined,
      });
      if (!res.ok) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setFeedback({ tone: "success", text: dict.common.saved });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}

      <Card className="card-pad">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="acc-q" className="field-label">
              {dict.common.search}
            </label>
            <input
              id="acc-q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.adminAccounts.searchPlaceholder}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="acc-status" className="field-label">
              {dict.common.status}
            </label>
            <select
              id="acc-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "suspended")}
              className="field-input"
            >
              <option value="all">{dict.common.all}</option>
              <option value="active">{dict.adminAccounts.statusActive}</option>
              <option value="suspended">{dict.adminAccounts.statusSuspended}</option>
            </select>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title={dict.adminAccounts.title} subtitle={`${filtered.length}`} />
        {filtered.length === 0 ? (
          <EmptyState title={dict.common.emptyTitle} />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{dict.common.label}</th>
                  <th>{dict.profile.city}</th>
                  <th>{dict.profile.regime}</th>
                  <th>{dict.common.status}</th>
                  <th>{dict.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((acc) => (
                  <tr key={acc.id}>
                    <td>
                      <p className="font-semibold text-ink">{acc.fullName}</p>
                      <p className="text-xs text-muted">
                        {acc.phone} · {getRoleLabel(locale, acc.role)}
                      </p>
                      {acc.status === "suspended" && acc.suspendedReason ? (
                        <p className="mt-1 text-xs text-danger">{acc.suspendedReason}</p>
                      ) : null}
                    </td>
                    <td className="text-xs">{acc.city}</td>
                    <td className="text-xs">{getRegimeLabel(locale, acc.regime)}</td>
                    <td>
                      <Badge tone={acc.status === "active" ? "success" : "danger"}>
                        {acc.status === "active"
                          ? dict.adminAccounts.statusActive
                          : dict.adminAccounts.statusSuspended}
                      </Badge>
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center gap-2">
                        {acc.status === "active" ? (
                          <input
                            type="text"
                            aria-label={dict.adminAccounts.reasonLabel}
                            placeholder={dict.adminAccounts.reasonPlaceholder}
                            value={reasons[acc.id] ?? ""}
                            onChange={(e) =>
                              setReasons((prev) => ({ ...prev, [acc.id]: e.target.value }))
                            }
                            className="field-input w-48 py-1.5 text-xs"
                          />
                        ) : null}
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleToggle(acc)}
                          className={
                            acc.status === "active"
                              ? "btn-danger px-3 py-1.5 text-xs"
                              : "btn-secondary px-3 py-1.5 text-xs"
                          }
                        >
                          {acc.status === "active"
                            ? dict.adminAccounts.suspend
                            : dict.adminAccounts.reactivate}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader title={dict.adminRules.audit} subtitle={`${auditLogs.length}`} />
        {auditLogs.length === 0 ? (
          <EmptyState title={dict.adminRules.auditEmpty} />
        ) : (
          <ul className="divide-y divide-line">
            {auditLogs.map((log) => (
              <li key={log.id} className="flex flex-wrap items-start justify-between gap-2 px-5 py-3 text-sm sm:px-6">
                <div>
                  <p className="font-medium text-ink">
                    <span className="font-mono text-xs text-primary-dark">{log.action}</span> · {log.detail}
                  </p>
                  <p className="text-xs text-muted">{log.actor}</p>
                </div>
                <time className="text-xs text-muted">{formatDate(log.createdAt, locale)}</time>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
