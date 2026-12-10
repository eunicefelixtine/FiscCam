"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { computeInvoiceTotals } from "@/lib/domain/operations";
import { formatMoney, formatPercent } from "@/lib/domain/money";
import { createInvoiceAction } from "@/app/actions/operations";
import { Alert, Card, CardHeader } from "@/components/ui";
import { Icon } from "@/components/ui/icon";

interface DraftLine {
  key: string;
  description: string;
  quantity: string;
  unitPrice: string;
}

function newLine(): DraftLine {
  return {
    key: Math.random().toString(36).slice(2),
    description: "",
    quantity: "1",
    unitPrice: "",
  };
}

export function InvoiceForm({
  locale,
  dict,
  tvaRate,
}: {
  locale: Locale;
  dict: Dictionary;
  tvaRate: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [exempt, setExempt] = useState(false);
  const [lines, setLines] = useState<DraftLine[]>([newLine()]);
  const [message, setMessage] = useState<{ tone: "danger" | "success"; text: string } | null>(null);

  const parsedLines = useMemo(
    () =>
      lines.map((line) => ({
        description: line.description.trim(),
        quantity: Number(line.quantity.replace(",", ".")) || 0,
        unitPriceHT: Number(line.unitPrice.replace(/[^\d]/g, "")) || 0,
      })),
    [lines],
  );

  const totals = useMemo(
    () => computeInvoiceTotals(parsedLines, { tvaRate, exempt }),
    [parsedLines, tvaRate, exempt],
  );

  const updateLine = (key: string, patch: Partial<DraftLine>) => {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);

    const cleanLines = parsedLines.filter((line) => line.description && line.unitPriceHT >= 0);
    if (!clientName.trim() || cleanLines.length === 0) {
      setMessage({ tone: "danger", text: dict.factures.errorLines });
      return;
    }

    startTransition(async () => {
      const result = await createInvoiceAction({
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim() || undefined,
        date,
        exempt,
        lines: cleanLines,
      });
      if (!result.ok) {
        setMessage({ tone: "danger", text: result.message });
        return;
      }
      router.push(`/${locale}/factures/${result.data.id}`);
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[1fr_330px] lg:items-start" noValidate>
      <Card>
        <CardHeader title={dict.factures.newInvoice} subtitle={dict.factures.subtitle} />
        <div className="card-pad space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="client">
                {dict.factures.client}
              </label>
              <input
                id="client"
                className="field-input"
                value={clientName}
                onChange={(event) => setClientName(event.target.value)}
                required
              />
            </div>
            <div>
              <label className="field-label" htmlFor="phone">
                {dict.factures.clientPhone}
              </label>
              <input
                id="phone"
                className="field-input"
                inputMode="tel"
                value={clientPhone}
                onChange={(event) => setClientPhone(event.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="invoice-date">
                {dict.common.date}
              </label>
              <input
                id="invoice-date"
                type="date"
                className="field-input"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm text-ink-soft">
                <input
                  type="checkbox"
                  className="size-4 rounded border-line"
                  checked={exempt}
                  onChange={(event) => setExempt(event.target.checked)}
                />
                {dict.factures.exempt}
              </label>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold">{dict.factures.lines}</h2>
              <button
                type="button"
                className="btn-secondary px-3 py-1.5 text-xs"
                onClick={() => setLines((current) => [...current, newLine()])}
              >
                + {dict.factures.addLine}
              </button>
            </div>
            <div className="space-y-3">
              {lines.map((line, index) => (
                <div key={line.key} className="rounded-xl border border-line bg-canvas/60 p-3">
                  <div className="grid gap-3 sm:grid-cols-[1fr_90px_130px_auto] sm:items-end">
                    <div>
                      <label className="field-label text-xs" htmlFor={`desc-${line.key}`}>
                        {dict.factures.description}
                      </label>
                      <input
                        id={`desc-${line.key}`}
                        className="field-input"
                        value={line.description}
                        onChange={(event) => updateLine(line.key, { description: event.target.value })}
                      />
                    </div>
                    <div>
                      <label className="field-label text-xs" htmlFor={`qty-${line.key}`}>
                        {dict.factures.quantity}
                      </label>
                      <input
                        id={`qty-${line.key}`}
                        className="field-input"
                        inputMode="decimal"
                        value={line.quantity}
                        onChange={(event) => updateLine(line.key, { quantity: event.target.value })}
                      />
                    </div>
                    <div>
                      <label className="field-label text-xs" htmlFor={`price-${line.key}`}>
                        {dict.factures.unitPrice}
                      </label>
                      <input
                        id={`price-${line.key}`}
                        className="field-input"
                        inputMode="numeric"
                        value={line.unitPrice}
                        onChange={(event) => updateLine(line.key, { unitPrice: event.target.value })}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn-ghost px-2 py-2 text-xs text-danger"
                      aria-label={`${dict.factures.removeLine} ${index + 1}`}
                      disabled={lines.length === 1}
                      onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))}
                    >
                      <Icon name="close" className="size-4" />
                    </button>
                  </div>
                  <p className="mt-2 text-right text-xs text-muted">
                    {dict.factures.lineTotal} :{" "}
                    <span className="font-semibold text-ink">
                      {formatMoney(
                        Math.round(parsedLines[index].quantity * parsedLines[index].unitPriceHT),
                        locale,
                      )}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>

          {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}

          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={pending}>
            {pending ? dict.common.loading : dict.factures.create}
          </button>
        </div>
      </Card>

      <Card>
        <CardHeader title={dict.factures.totalTTC} subtitle={dict.factures.subtitle} />
        <dl className="card-pad space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{dict.factures.totalHT}</dt>
            <dd className="font-semibold text-ink">{formatMoney(totals.totalHT, locale)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">
              {dict.factures.tva} ({exempt ? "0" : formatPercent(tvaRate, locale)})
            </dt>
            <dd className="font-semibold text-ink">{formatMoney(totals.tvaAmount, locale)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-line pt-3">
            <dt className="font-medium text-ink">{dict.factures.totalTTC}</dt>
            <dd className="text-lg font-semibold text-primary-dark">
              {formatMoney(totals.totalTTC, locale)}
            </dd>
          </div>
        </dl>
      </Card>
    </form>
  );
}
