"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { OperationCategory } from "@/lib/domain/types";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { createExpenseAction, createSaleAction } from "@/app/actions/operations";
import { enqueueOperation } from "@/lib/client/offline-queue";
import { Alert } from "@/components/ui";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function OperationForm({
  locale,
  dict,
  kind,
  categories,
  initial,
}: {
  locale: Locale;
  dict: Dictionary;
  kind: "sale" | "expense";
  categories: OperationCategory[];
  initial?: { date?: string; label?: string; categoryId?: string; amount?: number };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [date, setDate] = useState(initial?.date ?? today());
  const [label, setLabel] = useState(initial?.label ?? "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? categories[0]?.id ?? "");
  const [amount, setAmount] = useState(initial?.amount ? String(initial.amount) : "");
  const [feedback, setFeedback] = useState<
    { tone: "success" | "warning" | "danger"; text: string } | null
  >(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setFieldErrors({});

    const payload = {
      date,
      label: label.trim(),
      categoryId,
      amount: Number(amount.replace(/[^\d]/g, "")),
    };

    const localErrors: Record<string, string> = {};
    if (!payload.label) localErrors.label = dict.common.requiredFields;
    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      localErrors.amount = dict.common.requiredFields;
    }
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    // Hors ligne : on met en file locale sans tenter le réseau (BF-31).
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      enqueueOperation(kind, payload);
      setFeedback({ tone: "warning", text: dict.operations.offlineHint });
      setLabel("");
      setAmount("");
      return;
    }

    startTransition(async () => {
      try {
        const result =
          kind === "sale"
            ? await createSaleAction(payload)
            : await createExpenseAction(payload);
        if (!result.ok) {
          const flat: Record<string, string> = {};
          for (const [key, messages] of Object.entries(result.errors)) {
            flat[key.split(".").pop() ?? key] = messages[0] ?? result.message;
          }
          setFieldErrors(flat);
          setFeedback({ tone: "danger", text: result.message });
          return;
        }
        setFeedback({ tone: "success", text: dict.common.saved });
        setLabel("");
        setAmount("");
        router.refresh();
      } catch {
        // Échec réseau malgré l'état « en ligne » : la saisie reste locale.
        enqueueOperation(kind, payload);
        setFeedback({ tone: "warning", text: dict.operations.syncError });
        setLabel("");
        setAmount("");
      }
    });
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor={`${kind}-date`}>
            {dict.operations.date}
          </label>
          <input
            id={`${kind}-date`}
            type="date"
            className="field-input"
            value={date}
            max={today()}
            onChange={(event) => setDate(event.target.value)}
            required
          />
        </div>
        <div>
          <label className="field-label" htmlFor={`${kind}-amount`}>
            {dict.operations.amount}
          </label>
          <input
            id={`${kind}-amount`}
            inputMode="numeric"
            className="field-input"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="25 000"
            aria-invalid={Boolean(fieldErrors.amount)}
            required
          />
          {fieldErrors.amount ? <p className="field-error">{fieldErrors.amount}</p> : null}
        </div>
      </div>

      <div>
        <label className="field-label" htmlFor={`${kind}-label`}>
          {dict.operations.label}
        </label>
        <input
          id={`${kind}-label`}
          className="field-input"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder={dict.operations.labelPlaceholder}
          aria-invalid={Boolean(fieldErrors.label)}
          required
        />
        {fieldErrors.label ? <p className="field-error">{fieldErrors.label}</p> : null}
      </div>

      <div>
        <label className="field-label" htmlFor={`${kind}-category`}>
          {dict.operations.category}
        </label>
        <select
          id={`${kind}-category`}
          className="field-input"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {locale === "fr" ? category.labelFr : category.labelEn}
            </option>
          ))}
        </select>
      </div>

      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {pending
          ? dict.common.loading
          : kind === "sale"
            ? dict.operations.saveSale
            : dict.operations.saveExpense}
      </button>

      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}
      <p className="text-xs text-muted">{dict.operations.offlineHint}</p>
    </form>
  );
}
