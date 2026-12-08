"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Obligation, Payment } from "@/lib/domain/types";
import type { Locale } from "@/lib/i18n/config";
import { createPaymentAction, updatePaymentAction, cancelPaymentAction } from "@/app/actions/arielle";
import { queuePayment } from "@/lib/client/payment-offline";
import { Alert } from "@/components/ui";

export function PaymentForm({ locale, obligations, payment }: { locale: Locale; obligations: Obligation[]; payment?: Payment }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [obligationId, setObligationId] = useState(payment?.obligationId ?? obligations[0]?.id ?? "");
  const [amount, setAmount] = useState(payment ? String(payment.amount) : "");
  const [date, setDate] = useState(payment?.date ?? new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState<"cash" | "bank" | "mobile_money">(payment?.method ?? "bank");
  const [reference, setReference] = useState(payment?.reference ?? "");
  const [proofKey, setProofKey] = useState(payment?.proofKey ?? "");
  const [proofName, setProofName] = useState(payment?.proofName ?? "");
  const [feedback, setFeedback] = useState<{ tone: "success" | "warning" | "danger"; text: string } | null>(null);

  const labels = locale === "fr"
    ? { obligation: "Obligation", amount: "Montant (FCFA)", date: "Date", method: "Mode", reference: "Référence", proof: "Preuve (photo ou PDF)", save: "Enregistrer le paiement", cancel: "Annuler ce paiement", cash: "Espèces", bank: "Banque", momo: "Mobile Money", saved: "Paiement enregistré.", updated: "Paiement modifié.", cancelled: "Paiement annulé.", offline: "Paiement conservé hors ligne." }
    : { obligation: "Obligation", amount: "Amount (XAF)", date: "Date", method: "Method", reference: "Reference", proof: "Proof (photo or PDF)", save: "Record payment", cancel: "Cancel payment", cash: "Cash", bank: "Bank", momo: "Mobile Money", saved: "Payment recorded.", updated: "Payment updated.", cancelled: "Payment cancelled.", offline: "Payment saved offline." };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const numericAmount = Number(amount.replace(/[^\d]/g, ""));
    if (!obligationId || numericAmount <= 0) {
      setFeedback({ tone: "danger", text: locale === "fr" ? "Vérifiez l'obligation et le montant." : "Check the obligation and amount." });
      return;
    }

    const payload = {
      obligationId,
      amount: numericAmount,
      date,
      method,
      reference: reference.trim() || undefined,
      proofKey: proofKey || undefined,
      proofName: proofName || undefined,
    };

    if (!navigator.onLine && !payment) {
      queuePayment({ ...payload, clientId: crypto.randomUUID() });
      setFeedback({ tone: "warning", text: labels.offline });
      setAmount("");
      return;
    }

    startTransition(async () => {
      const result = payment
        ? await updatePaymentAction(payment.id, payload)
        : await createPaymentAction(payload);
      if (!result.ok) {
        setFeedback({ tone: "danger", text: result.message });
        return;
      }
      setFeedback({ tone: "success", text: payment ? labels.updated : labels.saved });
      router.refresh();
      if (!payment) setAmount("");
    });
  };

  const cancel = () => {
    if (!payment) return;
    if (!window.confirm(locale === "fr" ? "Annuler définitivement ce paiement ?" : "Permanently cancel this payment?")) return;
    startTransition(async () => {
      const result = await cancelPaymentAction(payment.id);
      setFeedback(result.ok
        ? { tone: "success", text: labels.cancelled }
        : { tone: "danger", text: result.message });
      if (result.ok) router.push(`/${locale}/paiements`);
    });
  };

  const readProof = (file?: File) => {
    if (!file) return;
    setProofName(file.name);
    const reader = new FileReader();
    reader.onload = () => setProofKey(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <div>
        <label className="field-label" htmlFor="payment-obligation">{labels.obligation}</label>
        <select id="payment-obligation" className="field-input" value={obligationId} onChange={(event) => setObligationId(event.target.value)} disabled={Boolean(payment)}>
          {obligations.map((obligation) => (
            <option key={obligation.id} value={obligation.id}>
              {locale === "fr" ? obligation.taxTypeLabelFr : obligation.taxTypeLabelEn} · {obligation.period}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="payment-amount">{labels.amount}</label>
          <input id="payment-amount" className="field-input" inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} required />
        </div>
        <div>
          <label className="field-label" htmlFor="payment-date">{labels.date}</label>
          <input id="payment-date" type="date" className="field-input" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(event) => setDate(event.target.value)} required />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="payment-method">{labels.method}</label>
          <select id="payment-method" className="field-input" value={method} onChange={(event) => setMethod(event.target.value as typeof method)}>
            <option value="cash">{labels.cash}</option>
            <option value="bank">{labels.bank}</option>
            <option value="mobile_money">{labels.momo}</option>
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="payment-reference">{labels.reference}</label>
          <input id="payment-reference" className="field-input" value={reference} onChange={(event) => setReference(event.target.value)} />
        </div>
      </div>
      <div>
        <label className="field-label" htmlFor="payment-proof">{labels.proof}</label>
        <input id="payment-proof" type="file" accept="image/*,.pdf" className="field-input" onChange={(event) => readProof(event.target.files?.[0])} />
        {proofName ? <p className="mt-2 text-xs text-muted">{proofName}</p> : null}
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn-primary" disabled={pending}>{pending ? "…" : labels.save}</button>
        {payment?.status === "recorded" ? <button type="button" className="btn-secondary text-danger" onClick={cancel} disabled={pending}>{labels.cancel}</button> : null}
      </div>
      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}
    </form>
  );
}
