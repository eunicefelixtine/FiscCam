"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { parseInvoiceText, SAMPLE_INVOICE_TEXT, type InvoiceScanResult } from "@/lib/domain/ocr";
import { createExpenseAction } from "@/app/actions/operations";
import { Alert, Badge, Card, CardHeader } from "@/components/ui";
import { Icon } from "@/components/ui/icon";
import { formatMoney } from "@/lib/domain/money";

export function ScanForm({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<InvoiceScanResult | null>(null);
  const [supplier, setSupplier] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState<{ tone: "success" | "danger" | "warning"; text: string } | null>(
    null,
  );
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedFile || !["image/jpeg", "image/png", "image/webp"].includes(selectedFile.type)) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const analyse = () => {
    setMessage(null);
    setSavedId(null);
    if (!text.trim()) {
      setMessage({ tone: "danger", text: dict.scan.noText });
      return;
    }
    const parsed = parseInvoiceText(text);
    setResult(parsed);
    setSupplier(parsed.supplier ?? "");
    setDate(parsed.date ?? new Date().toISOString().slice(0, 10));
    setAmount(parsed.amount ? String(parsed.amount) : "");
  };

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    const numericAmount = Number(amount.replace(/[^\d]/g, ""));
    if (!supplier.trim() || !numericAmount) {
      setMessage({ tone: "danger", text: dict.common.requiredFields });
      return;
    }
    startTransition(async () => {
      const response = await createExpenseAction({
        date,
        label: `${dict.scan.supplier}: ${supplier.trim()}`,
        categoryId: "achat_marchandises",
        amount: numericAmount,
      });
      if (!response.ok) {
        setMessage({ tone: "danger", text: response.message });
        return;
      }
      setSavedId(response.data.id);
      setMessage({ tone: "success", text: dict.common.saved });
      router.refresh();
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      <Card>
        <CardHeader title={dict.scan.title} subtitle={dict.scan.subtitle} />
        <div className="card-pad space-y-4">
          <Alert tone="info" title={dict.scan.engineNote} />

          <div>
            <label className="field-label" htmlFor="scan-file">
              {dict.scan.upload}
            </label>
            <input
              ref={fileInputRef}
              id="scan-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              capture="environment"
              className="field-input file:mr-3 file:rounded-lg file:border-0 file:bg-primary-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary-dark"
              onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
            />
            {selectedFile ? (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-line bg-canvas p-3">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={`${dict.scan.upload}: ${selectedFile.name}`}
                    className="size-16 rounded-lg border border-line bg-white object-cover"
                  />
                ) : (
                  <div className="grid size-16 shrink-0 place-items-center rounded-lg border border-line bg-white text-xs font-bold text-primary" aria-hidden="true">
                    PDF
                  </div>
                )}
                <p className="min-w-0 flex-1 truncate text-sm font-medium">{selectedFile.name}</p>
                <button
                  type="button"
                  className="btn-ghost text-xs"
                  onClick={() => {
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                >
                  {locale === "fr" ? "Retirer" : "Remove"}
                </button>
              </div>
            ) : null}
            {selectedFile ? (
              <p className="field-hint">
                {dict.scan.engineNote}
              </p>
            ) : null}
          </div>

          <div>
            <div className="mb-1.5 flex items-end justify-between">
              <label className="field-label mb-0" htmlFor="scan-text">
                {dict.scan.paste}
              </label>
              <button
                type="button"
                className="text-xs font-semibold text-primary"
                onClick={() => setText(SAMPLE_INVOICE_TEXT)}
              >
                {dict.scan.sample}
              </button>
            </div>
            <textarea
              id="scan-text"
              className="field-input min-h-40 font-mono text-xs"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={dict.scan.pastePlaceholder}
            />
          </div>

          <button type="button" className="btn-secondary w-full" onClick={analyse}>
            {dict.scan.parse}
          </button>

          {message && !savedId ? <Alert tone={message.tone}>{message.text}</Alert> : null}
        </div>
      </Card>

      <Card>
        <CardHeader
          title={dict.scan.resultTitle}
          subtitle={dict.scan.review}
          action={
            result ? (
              <Badge tone={result.confidence >= 0.66 ? "success" : "warning"}>
                {dict.scan.confidence} : {Math.round(result.confidence * 100)} %
              </Badge>
            ) : null
          }
        />
        {!result ? (
          <p className="card-pad text-sm text-muted">{dict.scan.preview}</p>
        ) : (
          <form className="card-pad space-y-4" onSubmit={save}>
            {result.confidence < 0.66 ? (
              <Alert tone="warning">{dict.scan.lowConfidence}</Alert>
            ) : null}

            <div>
              <label className="field-label" htmlFor="scan-supplier">
                {dict.scan.supplier}
              </label>
              <input
                id="scan-supplier"
                className="field-input"
                value={supplier}
                onChange={(event) => setSupplier(event.target.value)}
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="scan-date">
                  {dict.scan.date}
                </label>
                <input
                  id="scan-date"
                  type="date"
                  className="field-input"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                />
              </div>
              <div>
                <label className="field-label" htmlFor="scan-amount">
                  {dict.scan.amount}
                </label>
                <input
                  id="scan-amount"
                  className="field-input"
                  inputMode="numeric"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  required
                />
                {amount ? (
                  <p className="field-hint">{formatMoney(Number(amount), locale)}</p>
                ) : null}
              </div>
            </div>

            <button type="submit" className="btn-primary w-full" disabled={pending}>
              {pending ? dict.common.loading : dict.scan.prefill}
            </button>

            {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}
            {savedId ? (
              <Link href={`/${locale}/operations`} className="link inline-flex items-center gap-1.5 text-sm">
                {dict.scan.goToExpense}
                <Icon name="arrow-right" className="size-3.5" />
              </Link>
            ) : null}
          </form>
        )}
      </Card>
    </div>
  );
}
