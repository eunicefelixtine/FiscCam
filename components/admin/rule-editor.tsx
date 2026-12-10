"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { TaxRuleSet } from "@/lib/domain/types";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { createRuleVersionAction, updateRuleAction } from "@/app/actions/admin-rules";
import { Alert, Card, CardHeader } from "@/components/ui";

interface BracketDraft {
  key: string;
  upTo: string;
  amount: string;
  labelFr: string;
  labelEn: string;
}

function bracketDrafts(rule: TaxRuleSet | null): BracketDraft[] {
  if (!rule) {
    return [
      { key: "b1", upTo: "", amount: "0", labelFr: "", labelEn: "" },
    ];
  }
  return rule.igsBrackets.map((bracket, index) => ({
    key: `b${index}`,
    upTo: bracket.upTo === null ? "" : String(bracket.upTo),
    amount: String(bracket.amount),
    labelFr: bracket.labelFr,
    labelEn: bracket.labelEn,
  }));
}

function percent(value: number): string {
  // 0.1925 -> "19.25", 0.055 -> "5.5", 1 -> "100"
  return String(Number((value * 100).toFixed(4)));
}

export function RuleEditor({
  locale,
  dict,
  mode,
  rule,
  base,
}: {
  locale: Locale;
  dict: Dictionary;
  mode: "create" | "edit";
  rule: TaxRuleSet | null;
  base?: TaxRuleSet | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const source = rule ?? base ?? null;
  const readOnly = rule ? rule.status !== "draft" : false;

  const [year, setYear] = useState(String(source?.year ?? new Date().getFullYear() + 1));
  const [sourceLabel, setSourceLabel] = useState(source?.source ?? "");
  const [sourceDate, setSourceDate] = useState(source?.sourceDate ?? `${new Date().getFullYear() + 1}-01-01`);
  const [notesFr, setNotesFr] = useState(source?.notesFr ?? "");
  const [notesEn, setNotesEn] = useState(source?.notesEn ?? "");
  const [brackets, setBrackets] = useState<BracketDraft[]>(bracketDrafts(source));
  const [rate, setRate] = useState(percent(source?.reelIsRate ?? 0.25));
  const [minimum, setMinimum] = useState(String(source?.igsProfessionalTurnoverThreshold ?? 30000000));
  const [cac, setCac] = useState(percent(source?.igsCacRate ?? 0.1));
  const [cga, setCga] = useState(percent(source?.igsCgaReductionRate ?? 0.5));
  const [reelCac, setReelCac] = useState(percent(source?.reelCacRate ?? 0.1));
  const [reelAdvance, setReelAdvance] = useState(percent(source?.reelAdvanceRate ?? 0.022));
  const [tva, setTva] = useState(percent(source?.tvaRate ?? 0.1925));
  const [monthly, setMonthly] = useState(percent(source?.penalties.monthlyRate ?? 0.015));
  const [maxRate, setMaxRate] = useState(percent(source?.penalties.maxRate ?? 0.5));
  const [grace, setGrace] = useState(String(source?.penalties.graceDays ?? 30));
  const [igsDay, setIgsDay] = useState(String(source?.deadlines.igsDeclaration.day ?? 15));
  const [igsMonth, setIgsMonth] = useState(String(source?.deadlines.igsDeclaration.month ?? 4));
  const [qDay, setQDay] = useState(String(source?.deadlines.igsQuarterly.day ?? 15));
  const [qMonth, setQMonth] = useState(String(source?.deadlines.igsQuarterly.month ?? 4));
  const [dsfDay, setDsfDay] = useState(String(source?.deadlines.dsfAnnual.day ?? 15));
  const [dsfMonth, setDsfMonth] = useState(String(source?.deadlines.dsfAnnual.month ?? 3));
  const [feedback, setFeedback] = useState<{ tone: "danger" | "success"; text: string } | null>(null);

  const updateBracket = (key: string, patch: Partial<BracketDraft>) => {
    setBrackets((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    const payload = {
      year: Number(year),
      source: sourceLabel.trim(),
      sourceDate,
      notesFr,
      notesEn,
      igsBrackets: brackets.map((bracket) => ({
        upTo: bracket.upTo.trim() === "" ? null : Number(bracket.upTo.replace(/[^\d]/g, "")),
        amount: Number(bracket.amount.replace(/[^\d]/g, "")),
        labelFr: bracket.labelFr.trim(),
        labelEn: bracket.labelEn.trim(),
      })),
      reelIsRate: Number(rate) / 100,
      igsCacRate: Number(cac) / 100,
      igsCgaReductionRate: Number(cga) / 100,
      igsProfessionalTurnoverThreshold: Number(minimum.replace(/[^\d]/g, "")),
      reelCacRate: Number(reelCac) / 100,
      reelAdvanceRate: Number(reelAdvance) / 100,
      tvaRate: Number(tva) / 100,
      penalties: {
        monthlyRate: Number(monthly) / 100,
        maxRate: Number(maxRate) / 100,
        graceDays: Number(grace),
      },
      deadlines: {
        igsDeclaration: { day: Number(igsDay), month: Number(igsMonth) },
        igsQuarterly: { day: Number(qDay), month: Number(qMonth) },
        dsfAnnual: { day: Number(dsfDay), month: Number(dsfMonth) },
      },
    };

    startTransition(async () => {
      const result =
        mode === "create" || !rule
          ? await createRuleVersionAction(payload)
          : await updateRuleAction(rule.id, payload);
      if (!result.ok) {
        setFeedback({ tone: "danger", text: result.message });
        return;
      }
      router.push(`/${locale}/admin/regles/${result.data.id}`);
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {readOnly ? (
        <Alert tone="warning" title={dict.adminRules.onlyDraft}>
          {dict.adminRules.editorHint}
        </Alert>
      ) : null}

      <Card>
        <CardHeader title={dict.adminRules.editor} subtitle={dict.adminRules.editorHint} />
        <div className="card-pad grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="rules-year">
              {dict.adminRules.year}
            </label>
            <input
              id="rules-year"
              className="field-input"
              inputMode="numeric"
              value={year}
              onChange={(event) => setYear(event.target.value)}
              disabled={readOnly}
              required
            />
          </div>
          <div>
            <label className="field-label" htmlFor="rules-source-date">
              {dict.adminRules.sourceDate}
            </label>
            <input
              id="rules-source-date"
              type="date"
              className="field-input"
              value={sourceDate}
              onChange={(event) => setSourceDate(event.target.value)}
              disabled={readOnly}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="rules-source">
              {dict.adminRules.source}
            </label>
            <input
              id="rules-source"
              className="field-input"
              value={sourceLabel}
              onChange={(event) => setSourceLabel(event.target.value)}
              placeholder="Loi de finances 2026 — DGI"
              disabled={readOnly}
              required
            />
          </div>
          <div>
            <label className="field-label" htmlFor="rules-notes-fr">
              {dict.adminRules.notesFr}
            </label>
            <textarea
              id="rules-notes-fr"
              className="field-input min-h-24"
              value={notesFr}
              onChange={(event) => setNotesFr(event.target.value)}
              disabled={readOnly}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="rules-notes-en">
              {dict.adminRules.notesEn}
            </label>
            <textarea
              id="rules-notes-en"
              className="field-input min-h-24"
              value={notesEn}
              onChange={(event) => setNotesEn(event.target.value)}
              disabled={readOnly}
            />
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={dict.adminRules.igsTitle}
          subtitle={`${brackets.length} ${locale === "fr" ? "tranche(s)" : "bracket(s)"}`}
          action={
            <button
              type="button"
              className="btn-secondary px-3 py-1.5 text-xs"
              disabled={readOnly}
              onClick={() =>
                setBrackets((current) => [
                  ...current,
                  {
                    key: `b${Date.now()}`,
                    upTo: "",
                    amount: "0",
                    labelFr: "",
                    labelEn: "",
                  },
                ])
              }
            >
              + {dict.adminRules.addBracket}
            </button>
          }
        />
        <div className="card-pad space-y-3">
          {brackets.map((bracket) => (
            <div key={bracket.key} className="rounded-xl border border-line bg-canvas/50 p-3">
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr]">
                <div>
                  <label className="field-label text-xs">{dict.adminRules.upTo}</label>
                  <input
                    className="field-input"
                    inputMode="numeric"
                    value={bracket.upTo}
                    placeholder={locale === "fr" ? "sans limite" : "no limit"}
                    onChange={(event) => updateBracket(bracket.key, { upTo: event.target.value })}
                    disabled={readOnly}
                  />
                </div>
                <div>
                  <label className="field-label text-xs">{dict.adminRules.bracketAmount}</label>
                  <input
                    className="field-input"
                    inputMode="numeric"
                    value={bracket.amount}
                    onChange={(event) => updateBracket(bracket.key, { amount: event.target.value })}
                    disabled={readOnly}
                  />
                </div>
                <div className="flex items-end justify-end">
                  <button
                    type="button"
                    className="btn-ghost px-2 py-2 text-xs text-danger"
                    onClick={() => setBrackets((current) => current.filter((item) => item.key !== bracket.key))}
                    disabled={readOnly || brackets.length === 1}
                  >
                    {dict.adminRules.removeBracket}
                  </button>
                </div>
                <div>
                  <label className="field-label text-xs">{dict.adminRules.bracketLabelFr}</label>
                  <input
                    className="field-input"
                    value={bracket.labelFr}
                    onChange={(event) => updateBracket(bracket.key, { labelFr: event.target.value })}
                    disabled={readOnly}
                  />
                </div>
                <div>
                  <label className="field-label text-xs">{dict.adminRules.bracketLabelEn}</label>
                  <input
                    className="field-input"
                    value={bracket.labelEn}
                    onChange={(event) => updateBracket(bracket.key, { labelEn: event.target.value })}
                    disabled={readOnly}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader title={dict.adminRules.simplifiedTitle} />
          <div className="card-pad grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="rules-cac">
                {dict.adminRules.cacRate}
              </label>
              <input
                id="rules-cac"
                className="field-input"
                inputMode="decimal"
                value={cac}
                onChange={(event) => setCac(event.target.value)}
                disabled={readOnly}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="rules-cga">
                {dict.adminRules.cgaReduction}
              </label>
              <input
                id="rules-cga"
                className="field-input"
                inputMode="decimal"
                value={cga}
                onChange={(event) => setCga(event.target.value)}
                disabled={readOnly}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="rules-minimum">
                {dict.adminRules.professionalThreshold}
              </label>
              <input
                id="rules-minimum"
                className="field-input"
                inputMode="numeric"
                value={minimum}
                onChange={(event) => setMinimum(event.target.value)}
                disabled={readOnly}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="rules-tva">
                {dict.adminRules.tvaRate} (%)
              </label>
              <input
                id="rules-tva"
                className="field-input"
                inputMode="decimal"
                value={tva}
                onChange={(event) => setTva(event.target.value)}
                disabled={readOnly}
              />
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title={dict.adminRules.reelTitle} />
          <div className="card-pad grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="rules-reel-is">
                {dict.adminRules.reelIsRate}
              </label>
              <input
                id="rules-reel-is"
                className="field-input"
                inputMode="decimal"
                value={rate}
                onChange={(event) => setRate(event.target.value)}
                disabled={readOnly}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="rules-reel-cac">
                {dict.adminRules.reelCacRate}
              </label>
              <input
                id="rules-reel-cac"
                className="field-input"
                inputMode="decimal"
                value={reelCac}
                onChange={(event) => setReelCac(event.target.value)}
                disabled={readOnly}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="rules-reel-advance">
                {dict.adminRules.reelAdvanceRate}
              </label>
              <input
                id="rules-reel-advance"
                className="field-input"
                inputMode="decimal"
                value={reelAdvance}
                onChange={(event) => setReelAdvance(event.target.value)}
                disabled={readOnly}
              />
            </div>
          </div>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader title={dict.adminRules.penaltiesTitle} />
          <div className="card-pad grid gap-4 sm:grid-cols-3">
            <div>
              <label className="field-label" htmlFor="rules-monthly">
                {dict.adminRules.monthlyRate} (%)
              </label>
              <input
                id="rules-monthly"
                className="field-input"
                inputMode="decimal"
                value={monthly}
                onChange={(event) => setMonthly(event.target.value)}
                disabled={readOnly}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="rules-max">
                {dict.adminRules.maxRate} (%)
              </label>
              <input
                id="rules-max"
                className="field-input"
                inputMode="decimal"
                value={maxRate}
                onChange={(event) => setMaxRate(event.target.value)}
                disabled={readOnly}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="rules-grace">
                {dict.adminRules.graceDays}
              </label>
              <input
                id="rules-grace"
                className="field-input"
                inputMode="numeric"
                value={grace}
                onChange={(event) => setGrace(event.target.value)}
                disabled={readOnly}
              />
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title={dict.adminRules.deadlinesTitle} />
        <div className="card-pad grid gap-4 sm:grid-cols-3">
          <div>
            <p className="field-label">{dict.adminRules.igsDeadline}</p>
            <div className="flex gap-2">
              <input
                aria-label={`${dict.adminRules.igsDeadline} — ${dict.common.date}`}
                className="field-input"
                inputMode="numeric"
                value={igsDay}
                onChange={(event) => setIgsDay(event.target.value)}
                disabled={readOnly}
              />
              <input
                aria-label={`${dict.adminRules.igsDeadline} — ${locale === "fr" ? "mois" : "month"}`}
                className="field-input"
                inputMode="numeric"
                value={igsMonth}
                onChange={(event) => setIgsMonth(event.target.value)}
                disabled={readOnly}
              />
            </div>
          </div>
          <div>
            <p className="field-label">{dict.adminRules.quarterlyDeadline}</p>
            <div className="flex gap-2">
              <input
                aria-label={`${dict.adminRules.quarterlyDeadline} — ${dict.common.date}`}
                className="field-input"
                inputMode="numeric"
                value={qDay}
                onChange={(event) => setQDay(event.target.value)}
                disabled={readOnly}
              />
              <input
                aria-label={`${dict.adminRules.quarterlyDeadline} — ${locale === "fr" ? "mois" : "month"}`}
                className="field-input"
                inputMode="numeric"
                value={qMonth}
                onChange={(event) => setQMonth(event.target.value)}
                disabled={readOnly}
              />
            </div>
          </div>
          <div>
            <p className="field-label">{dict.adminRules.dsfDeadline}</p>
            <div className="flex gap-2">
              <input
                aria-label={`${dict.adminRules.dsfDeadline} — ${dict.common.date}`}
                className="field-input"
                inputMode="numeric"
                value={dsfDay}
                onChange={(event) => setDsfDay(event.target.value)}
                disabled={readOnly}
              />
              <input
                aria-label={`${dict.adminRules.dsfDeadline} — ${locale === "fr" ? "mois" : "month"}`}
                className="field-input"
                inputMode="numeric"
                value={dsfMonth}
                onChange={(event) => setDsfMonth(event.target.value)}
                disabled={readOnly}
              />
            </div>
          </div>
        </div>
      </Card>

      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}

      {!readOnly ? (
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending
              ? dict.common.loading
              : mode === "create"
                ? dict.adminRules.createDraft
                : dict.adminRules.saveDraft}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => router.push(`/${locale}/admin/regles`)}
          >
            {dict.common.cancel}
          </button>
        </div>
      ) : null}
      <p className="text-xs text-muted">{dict.disclaimer.provisional}</p>
    </form>
  );
}
