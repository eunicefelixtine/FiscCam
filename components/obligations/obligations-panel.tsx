"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createManualObligationAction,
  generateObligationsAction,
} from "@/app/actions/obligations";
import {
  Alert,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  Stat,
  type BadgeTone,
} from "@/components/ui";
import { filterObligations } from "@/lib/domain/obligations";
import { hasPermission } from "@/lib/domain/accounts";
import { formatDate, formatMoney } from "@/lib/domain/money";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type {
  Establishment,
  ObligationStatus,
  ObligationWithStatus,
  Role,
  TaxObligationType,
} from "@/lib/domain/types";

export const STATUS_TONE: Record<ObligationStatus, BadgeTone> = {
  upcoming: "neutral",
  due: "warning",
  partially_paid: "info",
  paid: "success",
  overdue: "danger",
  late: "danger",
  cancelled: "neutral",
};

export function ObligationsPanel({
  locale,
  dict,
  effectiveRole,
  obligations,
  establishments,
  defaultYear,
}: {
  locale: Locale;
  dict: Dictionary;
  effectiveRole: Role;
  obligations: ObligationWithStatus[];
  establishments: Establishment[];
  defaultYear: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [statusFilter, setStatusFilter] = useState<ObligationStatus | "all">("all");
  const [estFilter, setEstFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<TaxObligationType | "all">("all");
  const [query, setQuery] = useState("");
  const [genYear, setGenYear] = useState(defaultYear);
  const [showManual, setShowManual] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  // Formulaire ajout manuel (BF-08)
  const [manualEst, setManualEst] = useState(establishments[0]?.id ?? "");
  const [manualType, setManualType] = useState<TaxObligationType>("TAXE_COMMUNALE");
  const [manualTitle, setManualTitle] = useState("");
  const [manualPeriod, setManualPeriod] = useState("2026");
  const [manualDueDate, setManualDueDate] = useState(`${defaultYear}-12-20`);
  const [manualAmount, setManualAmount] = useState("25000");
  const [manualNotes, setManualNotes] = useState("");

  const canWrite = hasPermission(effectiveRole, "obligations.write");

  const filtered = useMemo(
    () =>
      filterObligations(obligations, {
        status: statusFilter,
        establishmentId: estFilter,
        taxType: typeFilter,
        query,
      }),
    [obligations, statusFilter, estFilter, typeFilter, query],
  );

  const summary = useMemo(() => {
    let totalDue = 0;
    let totalPaid = 0;
    let overdueCount = 0;
    let totalPenalties = 0;
    for (const o of filtered) {
      totalDue += o.remainingAmount;
      totalPaid += o.paidAmount;
      if (o.status === "overdue") overdueCount += 1;
      if (o.penalty) totalPenalties += o.penalty.penaltyAmount;
    }
    return { totalDue, totalPaid, overdueCount, totalPenalties };
  }, [filtered]);

  const estNames = useMemo(
    () => new Map(establishments.map((e) => [e.id, e.name])),
    [establishments],
  );

  function handleGenerate() {
    setFeedback(null);
    startTransition(async () => {
      const res = await generateObligationsAction(
        genYear,
        estFilter !== "all" ? estFilter : undefined,
      );
      if (!res.ok) {
        setFeedback({ tone: "danger", text: res.message });
        return;
      }
      setFeedback({
        tone: "success",
        text:
          locale === "fr"
            ? `Génération ${genYear} : ${res.data.created} créée(s), ${res.data.skippedDuplicates} déjà présente(s).`
            : `${genYear} generation: ${res.data.created} created, ${res.data.skippedDuplicates} already present.`,
      });
      router.refresh();
    });
  }

  function handleAddManual(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createManualObligationAction({
        establishmentId: manualEst,
        taxType: manualType,
        titleFr: manualTitle,
        periodLabel: manualPeriod,
        fiscalYear: Number(manualDueDate.slice(0, 4)) || defaultYear,
        dueDate: manualDueDate,
        estimatedAmount: Number(manualAmount) || 0,
        notes: manualNotes,
      });
      if (!res.ok) {
        setFeedback({ tone: "danger", text: Object.values(res.errors)[0]?.[0] ?? res.message });
        return;
      }
      setManualTitle("");
      setManualNotes("");
      setShowManual(false);
      setFeedback({ tone: "success", text: dict.common.saved });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={dict.obligations.remainingAmount} value={formatMoney(summary.totalDue, locale)} />
        <Stat label={dict.obligations.paidAmount} value={formatMoney(summary.totalPaid, locale)} tone="success" />
        <Stat
          label={dict.obligations.statuses.overdue}
          value={summary.overdueCount}
          tone={summary.overdueCount > 0 ? "danger" : "neutral"}
        />
        <Stat
          label={dict.obligations.penaltyAmount}
          value={formatMoney(summary.totalPenalties, locale)}
          tone={summary.totalPenalties > 0 ? "danger" : "neutral"}
        />
      </div>

      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}

      <Card className="card-pad space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="obl-q" className="field-label">
                {dict.common.search}
              </label>
              <input
                id="obl-q"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="IGS, patente, taxe…"
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="obl-status" className="field-label">
                {dict.obligations.filterStatus}
              </label>
              <select
                id="obl-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ObligationStatus | "all")}
                className="field-input"
              >
                <option value="all">{dict.common.all}</option>
                {(["overdue", "due", "partially_paid", "upcoming", "paid"] as const).map((st) => (
                  <option key={st} value={st}>
                    {dict.obligations.statuses[st]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="obl-est" className="field-label">
                {dict.obligations.filterEst}
              </label>
              <select
                id="obl-est"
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
            <div>
              <label htmlFor="obl-type" className="field-label">
                {dict.obligations.filterType}
              </label>
              <select
                id="obl-type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as TaxObligationType | "all")}
                className="field-input"
              >
                <option value="all">{dict.common.all}</option>
                <option value="IGS">IGS</option>
                <option value="PATENTE">{locale === "fr" ? "Patente" : "Business licence"}</option>
                <option value="REEL_SIMPLIFIE_ACOMPTE">
                  {locale === "fr" ? "Réel simplifié (acompte)" : "Simplified actual (installment)"}
                </option>
                <option value="REEL_SIMPLIFIE_SOLDE">
                  {locale === "fr" ? "Réel simplifié (solde)" : "Simplified actual (balance)"}
                </option>
                <option value="TAXE_COMMUNALE">
                  {locale === "fr" ? "Taxe communale" : "Municipal tax"}
                </option>
                <option value="REEL_MENSUEL">
                  {locale === "fr" ? "Déclaration mensuelle" : "Monthly return"}
                </option>
                <option value="AUTRE">{locale === "fr" ? "Autre" : "Other"}</option>
              </select>
            </div>
          </div>

          {canWrite ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  aria-label={dict.obligations.generateYear}
                  min={2024}
                  max={2035}
                  value={genYear}
                  onChange={(e) => setGenYear(Number(e.target.value) || defaultYear)}
                  className="field-input w-24"
                />
                <button
                  type="button"
                  disabled={pending}
                  onClick={handleGenerate}
                  className="btn-secondary text-xs"
                >
                  {dict.obligations.generateBtn}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowManual((v) => !v)}
                className="btn-primary text-xs"
              >
                + {dict.obligations.addManualBtn}
              </button>
            </div>
          ) : null}
        </div>

        {showManual && canWrite ? (
          <form onSubmit={handleAddManual} className="rounded-xl border border-line bg-canvas/50 p-4 space-y-4">
            <h3 className="text-sm font-semibold text-ink">{dict.obligations.manualTitle}</h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="man-est" className="field-label">
                  {dict.obligations.establishment}
                </label>
                <select
                  id="man-est"
                  value={manualEst}
                  onChange={(e) => setManualEst(e.target.value)}
                  className="field-input"
                >
                  {establishments.map((est) => (
                    <option key={est.id} value={est.id}>
                      {est.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="man-type" className="field-label">
                  {dict.obligations.taxType}
                </label>
                <select
                  id="man-type"
                  value={manualType}
                  onChange={(e) => setManualType(e.target.value as TaxObligationType)}
                  className="field-input"
                >
                  <option value="TAXE_COMMUNALE">
                    {locale === "fr" ? "Taxe communale" : "Municipal tax"}
                  </option>
                  <option value="PATENTE">{locale === "fr" ? "Patente" : "Business licence"}</option>
                  <option value="IGS">IGS</option>
                  <option value="AUTRE">{locale === "fr" ? "Autre" : "Other"}</option>
                </select>
              </div>
              <div>
                <label htmlFor="man-title" className="field-label">
                  {dict.obligations.titleFr}
                </label>
                <input
                  id="man-title"
                  type="text"
                  required
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="Ex. Taxe marché central"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="man-period" className="field-label">
                  {dict.obligations.period}
                </label>
                <input
                  id="man-period"
                  type="text"
                  required
                  value={manualPeriod}
                  onChange={(e) => setManualPeriod(e.target.value)}
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="man-due" className="field-label">
                  {dict.obligations.dueDate}
                </label>
                <input
                  id="man-due"
                  type="date"
                  required
                  value={manualDueDate}
                  onChange={(e) => setManualDueDate(e.target.value)}
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="man-amt" className="field-label">
                  {dict.obligations.estimatedAmount}
                </label>
                <input
                  id="man-amt"
                  type="number"
                  min={0}
                  required
                  value={manualAmount}
                  onChange={(e) => setManualAmount(e.target.value)}
                  className="field-input"
                />
              </div>
            </div>
            <div>
              <label htmlFor="man-notes" className="field-label">
                {dict.obligations.notes}
              </label>
              <input
                id="man-notes"
                type="text"
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                className="field-input"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={pending} className="btn-primary text-xs">
                {dict.common.save}
              </button>
              <button type="button" onClick={() => setShowManual(false)} className="btn-ghost text-xs">
                {dict.common.cancel}
              </button>
            </div>
          </form>
        ) : null}
      </Card>

      <Card>
        <CardHeader
          title={dict.obligations.title}
          subtitle={`${filtered.length} ${locale === "fr" ? "obligation(s)" : "obligation(s)"}`}
        />
        {filtered.length === 0 ? (
          <EmptyState title={dict.common.emptyTitle} description={dict.common.emptyDescription} />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{dict.common.label}</th>
                  <th>{dict.obligations.establishment}</th>
                  <th>{dict.obligations.dueDate}</th>
                  <th>{dict.obligations.estimatedAmount}</th>
                  <th>{dict.obligations.remainingAmount}</th>
                  <th>{dict.common.status}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <p className="font-semibold text-ink">
                        {locale === "fr" ? item.titleFr : item.titleEn}
                      </p>
                      <p className="text-xs text-muted">
                        {item.periodLabel} ·{" "}
                        {item.source === "generated"
                          ? dict.obligations.sourceGenerated
                          : dict.obligations.sourceManual}
                      </p>
                    </td>
                    <td className="text-xs">{estNames.get(item.establishmentId) ?? "—"}</td>
                    <td className="whitespace-nowrap text-xs">{formatDate(item.dueDate, locale)}</td>
                    <td className="whitespace-nowrap text-xs font-medium">
                      {formatMoney(item.estimatedAmount, locale)}
                    </td>
                    <td className="whitespace-nowrap text-xs">
                      <span className="font-semibold text-ink">
                        {formatMoney(item.remainingAmount, locale)}
                      </span>
                      {item.penalty && item.penalty.penaltyAmount > 0 ? (
                        <span className="block text-[11px] text-danger">
                          + {formatMoney(item.penalty.penaltyAmount, locale)} ({dict.obligations.penaltyAmount})
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <Badge tone={STATUS_TONE[item.status]}>
                        {dict.obligations.statuses[item.status]}
                      </Badge>
                    </td>
                    <td className="text-right">
                      <Link href={`/${locale}/obligations/${item.id}`} className="link text-xs">
                        {dict.common.details}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
