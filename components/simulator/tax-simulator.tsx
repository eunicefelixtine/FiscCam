"use client";

import { useMemo, useState } from "react";
import type { TaxRuleSet } from "@/lib/domain/types";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getRegimeLabel } from "@/lib/i18n/dictionaries";
import { estimateTax, pickRuleSetForYear, REGIME_LABELS } from "@/lib/domain/tax";
import { formatMoney, formatPercent } from "@/lib/domain/money";
import { Alert, Badge, Card, CardHeader, EmptyState } from "@/components/ui";

const REGIMES = ["IGS", "REEL"] as const;

export function TaxSimulator({
  locale,
  dict,
  ruleSets,
  years,
}: {
  locale: Locale;
  dict: Dictionary;
  ruleSets: TaxRuleSet[];
  years: number[];
}) {
  const [turnover, setTurnover] = useState("12000000");
  const [year, setYear] = useState(years[0] ?? new Date().getFullYear());
  const [regime, setRegime] = useState<(typeof REGIMES)[number]>("IGS");
  const [cgaMember, setCgaMember] = useState(false);
  const [isProfessional, setIsProfessional] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const rules = useMemo(() => pickRuleSetForYear(ruleSets, year), [ruleSets, year]);
  const numericTurnover = Number(turnover.replace(/[^\d]/g, ""));

  const estimate = useMemo(() => {
    if (!rules || !Number.isFinite(numericTurnover) || numericTurnover < 0) return null;
    try {
      return estimateTax(regime, numericTurnover, rules, { cgaMember, isProfessional });
    } catch {
      return null;
    }
  }, [rules, regime, numericTurnover, cgaMember, isProfessional]);

  const valid = numericTurnover > 0 && Boolean(rules);
  const show = submitted && valid;

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr] lg:items-start">
      <Card>
        <CardHeader title={dict.simulateur.title} subtitle={dict.simulateur.subtitle} />
        <form
          className="space-y-4 card-pad"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
          }}
        >
          <div>
            <label className="field-label" htmlFor="turnover">
              {dict.simulateur.turnover}
            </label>
            <input
              id="turnover"
              className="field-input"
              inputMode="numeric"
              autoComplete="off"
              value={turnover}
              onChange={(event) => setTurnover(event.target.value)}
              aria-describedby="turnover-hint"
              aria-invalid={submitted && !valid}
            />
            <p id="turnover-hint" className="field-hint">
              {dict.simulateur.turnoverHint}
            </p>
            {submitted && !valid ? (
              <p className="field-error">{dict.simulateur.errors.turnover}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="year">
                {dict.simulateur.year}
              </label>
              <select
                id="year"
                className="field-input"
                value={year}
                onChange={(event) => setYear(Number(event.target.value))}
              >
                {years.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="regime">
                {dict.simulateur.regime}
              </label>
              <select
                id="regime"
                className="field-input"
                value={regime}
                onChange={(event) => setRegime(event.target.value as (typeof REGIMES)[number])}
              >
                {REGIMES.map((option) => (
                  <option key={option} value={option}>
                    {getRegimeLabel(locale, option)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {regime === "IGS" ? (
            <fieldset className="space-y-2 rounded-xl border border-line p-3">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">
                {dict.common.details}
              </legend>
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={cgaMember}
                  onChange={(event) => setCgaMember(event.target.checked)}
                />
                <span>{dict.simulateur.cgaMember}</span>
              </label>
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={isProfessional}
                  onChange={(event) => setIsProfessional(event.target.checked)}
                />
                <span>{dict.simulateur.professional}</span>
              </label>
            </fieldset>
          ) : null}

          <button type="submit" className="btn-primary w-full">
            {dict.simulateur.estimate}
          </button>

          {rules ? (
            <div className="rounded-xl bg-canvas px-3 py-2.5 text-xs text-muted">
              <span className="font-semibold text-ink-soft">
                {dict.simulateur.rulesVersion} :
              </span>{" "}
              {rules.year} · v{rules.version} —{" "}
              <Badge tone={rules.status === "published" ? "success" : "warning"}>
                {dict.adminRules.statusLabels[rules.status]}
              </Badge>
            </div>
          ) : (
            <Alert tone="danger">{dict.simulateur.errors.rules}</Alert>
          )}
        </form>
      </Card>

      <div className="space-y-5">
        {!show ? (
          <Card>
            <EmptyState
              title={dict.simulateur.results}
              description={dict.disclaimer.text}
            />
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader
                title={dict.simulateur.results}
                subtitle={getRegimeLabel(locale, regime)}
                action={<Badge tone="warning">{dict.disclaimer.badge}</Badge>}
              />
              <div className="card-pad">
                {estimate?.regimeRequired === "REEL" ? (
                  <Alert tone="warning" title={dict.simulateur.thresholdTitle}>
                    {dict.simulateur.thresholdWarning}
                  </Alert>
                ) : estimate && estimate.estimable ? (
                  <>
                    <p className="text-4xl font-semibold tracking-tight text-primary-dark">
                      {formatMoney(estimate.amount, locale)}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {dict.simulateur.method} :{" "}
                      {locale === "fr" ? estimate.methodFr : estimate.methodEn}
                    </p>
                    <dl className="mt-5 grid gap-3 border-t border-line pt-4 text-sm sm:grid-cols-2">
                      {estimate.classNumber !== null ? (
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                            {dict.simulateur.classLabel}
                          </dt>
                          <dd className="mt-0.5 font-medium">{estimate.classNumber}</dd>
                        </div>
                      ) : null}
                      {estimate.bracket ? (
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                            {dict.simulateur.bracket}
                          </dt>
                          <dd className="mt-0.5 font-medium">
                            {locale === "fr" ? estimate.bracket.labelFr : estimate.bracket.labelEn}
                          </dd>
                        </div>
                      ) : null}
                      {estimate.principalAmount !== null ? (
                        <div>
                          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                            {dict.simulateur.principal}
                          </dt>
                          <dd className="mt-0.5 font-medium">
                            {formatMoney(estimate.principalAmount, locale)}
                          </dd>
                        </div>
                      ) : null}
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                          {dict.simulateur.cgaDiscount}
                        </dt>
                        <dd className="mt-0.5 font-medium">
                          {estimate.cgaApplied
                            ? `− ${formatMoney(estimate.cgaDiscount, locale)}`
                            : dict.simulateur.cgaNotApplied}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                          {dict.simulateur.cacAmount}
                        </dt>
                        <dd className="mt-0.5 font-medium">
                          {formatMoney(estimate.cacAmount, locale)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                          {dict.simulateur.rulesVersion}
                        </dt>
                        <dd className="mt-0.5 font-medium">
                          {estimate.ruleYear} · v{estimate.ruleVersion}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                          {dict.simulateur.sourceDate}
                        </dt>
                        <dd className="mt-0.5 font-medium">
                          {new Date(estimate.sourceDate).toLocaleDateString(
                            locale === "fr" ? "fr-FR" : "en-GB",
                          )}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                          {dict.simulateur.reference}
                        </dt>
                        <dd className="mt-0.5 font-medium">{estimate.source}</dd>
                      </div>
                    </dl>
                  </>
                ) : (
                  <Alert tone="info" title={dict.simulateur.notEstimable}>
                    {dict.simulateur.realNotice}
                  </Alert>
                )}

                <div className="mt-5">
                  <Alert
                    tone={estimate?.ruleStatus === "published" ? "info" : "warning"}
                    title={dict.disclaimer.badge}
                  >
                    {estimate?.ruleStatus === "published"
                      ? dict.disclaimer.text
                      : dict.disclaimer.provisional}
                  </Alert>
                </div>
              </div>
            </Card>
          </>
        )}

        <Card className="card-pad">
          <h2 className="text-sm font-semibold">{dict.simulateur.reference}</h2>
          <ul className="mt-2 space-y-1 text-xs text-muted">
            <li>{REGIME_LABELS.IGS[locale]}</li>
            <li>{REGIME_LABELS.REEL[locale]}</li>
            {rules ? (
              <li>
                {locale === "fr"
                  ? `IGS art. C 40 (loi n° 2024/020) : CAC ${formatPercent(rules.igsCacRate, locale)}, réduction CGA ${formatPercent(rules.igsCgaReductionRate, locale)}.`
                  : `IGS s. C 40 (Law 2024/020): CAC ${formatPercent(rules.igsCacRate, locale)}, CGA reduction ${formatPercent(rules.igsCgaReductionRate, locale)}.`}
              </li>
            ) : null}
            <li>{dict.disclaimer.text}</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
