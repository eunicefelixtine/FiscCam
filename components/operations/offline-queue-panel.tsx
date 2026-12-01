"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { listQueue, removeFromQueue, subscribeToQueue, type QueuedOperation } from "@/lib/client/offline-queue";
import { syncOfflineAction } from "@/app/actions/operations";
import { Alert, Badge } from "@/components/ui";
import { categoryLabel } from "@/lib/domain/operations";
import { formatMoney } from "@/lib/domain/money";

export function OfflineQueuePanel({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [items, setItems] = useState<QueuedOperation[]>([]);
  const [message, setMessage] = useState<{ tone: "success" | "danger" | "warning"; text: string } | null>(
    null,
  );

  useEffect(() => {
    const refresh = () => setItems(listQueue());
    refresh();
    return subscribeToQueue(refresh);
  }, []);

  const sync = () => {
    if (items.length === 0) return;
    setMessage(null);
    startTransition(async () => {
      try {
        const sales = items
          .filter((item) => item.kind === "sale")
          .map(({ kind: _kind, queuedAt: _queuedAt, ...rest }) => rest);
        const expenses = items
          .filter((item) => item.kind === "expense")
          .map(({ kind: _kind, queuedAt: _queuedAt, ...rest }) => rest);
        const result = await syncOfflineAction({ sales, expenses });
        if (!result.ok) {
          setMessage({ tone: "danger", text: result.message });
          return;
        }
        removeFromQueue(items.map((item) => item.clientId));
        setMessage({
          tone: "success",
          text: dict.operations.syncResult
            .replace("{sales}", String(result.data.acceptedSales))
            .replace("{expenses}", String(result.data.acceptedExpenses))
            .replace("{duplicates}", String(result.data.duplicates)),
        });
        router.refresh();
      } catch {
        setMessage({ tone: "danger", text: dict.operations.syncError });
      }
    });
  };

  return (
    <div className="card card-pad">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">{dict.operations.queueTitle}</h2>
          <p className="mt-0.5 text-xs text-muted">
            {items.length === 0 ? dict.operations.queueEmpty : `${items.length} ${dict.operations.queueCount}`}
          </p>
        </div>
        <Badge tone={items.length === 0 ? "success" : "warning"}>
          {items.length === 0 ? dict.common.online : `${items.length}`}
        </Badge>
      </div>

      {items.length > 0 ? (
        <>
          <ul className="mt-4 divide-y divide-line text-sm">
            {items.map((item) => (
              <li key={item.clientId} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{item.label}</span>
                  <span className="text-xs text-muted">
                    {item.date} · {categoryLabel(item.categoryId, locale)}
                  </span>
                </span>
                <span className="font-semibold text-ink">{formatMoney(item.amount, locale)}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="btn-primary mt-3 w-full sm:w-auto" onClick={sync} disabled={pending}>
            {pending ? dict.operations.syncing : dict.operations.sync}
          </button>
        </>
      ) : null}

      {message ? (
        <div className="mt-3">
          <Alert tone={message.tone}>{message.text}</Alert>
        </div>
      ) : null}
    </div>
  );
}
