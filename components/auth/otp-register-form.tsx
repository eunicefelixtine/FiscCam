"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  requestRegisterOtpAction,
  verifyRegisterOtpAction,
} from "@/app/actions/auth";
import { Alert, Card } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getRegimeLabel } from "@/lib/i18n/dictionaries";
import { formatMoney } from "@/lib/domain/money";
import type { Regime } from "@/lib/domain/types";

export function OtpRegisterForm({
  locale,
  dict,
  nextPath = null,
}: {
  locale: Locale;
  dict: Dictionary;
  nextPath?: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [step, setStep] = useState<"details" | "code">("details");

  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [niu, setNiu] = useState("");
  const [activity, setActivity] = useState("");
  const [city, setCity] = useState("");
  const [taxOffice, setTaxOffice] = useState("");
  const [regime, setRegime] = useState<Regime>("IGS");
  const [turnover, setTurnover] = useState("");
  const [code, setCode] = useState("");
  const [sandboxCode, setSandboxCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await requestRegisterOtpAction({ phone });
      if (!res.ok) {
        setError(res.errors.phone?.[0] ?? res.message);
        return;
      }
      setPhone(res.data.phone);
      setSandboxCode(res.data.sandboxCode ?? null);
      setStep("code");
    });
  }

  function handleConfirmRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await verifyRegisterOtpAction({
        phone,
        code,
        fullName,
        businessName,
        niu,
        activity,
        city,
        taxOffice,
        regime,
        estimatedAnnualTurnover: Number(turnover) || 0,
      });
      if (!res.ok) {
        setError(Object.values(res.errors)[0]?.[0] ?? res.message);
        return;
      }
      const target =
        nextPath && !nextPath.includes("/admin") ? nextPath : `/${locale}/profil`;
      router.push(target);
      router.refresh();
    });
  }

  const loginHref = nextPath
    ? `/${locale}/connexion?next=${encodeURIComponent(nextPath)}`
    : `/${locale}/connexion`;

  return (
    <Card className="mx-auto max-w-3xl">
      <div className="card-pad space-y-5">
        {error ? <Alert tone="danger">{error}</Alert> : null}

        {step === "details" ? (
          <form onSubmit={handleRequestOtp} className="space-y-5">
            <div className="flex items-center gap-3 border-b border-line pb-3">
              <span className="grid size-7 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                1
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{dict.register.identitySection}</p>
                <p className="text-xs text-muted">{dict.register.reassurance}</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-fullname" className="field-label">
                  {dict.register.fullNameLabel}
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex. Samuel Ndongo"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="reg-phone" className="field-label">
                  {dict.auth.phoneLabel}
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+237 677 11 22 33"
                  className="field-input"
                />
                <p className="field-hint">{dict.auth.phoneHint}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 border-b border-line pb-3 pt-1">
              <span className="grid size-7 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                2
              </span>
              <p className="text-sm font-semibold text-ink">{dict.register.businessSection}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-biz" className="field-label">
                  {dict.register.businessNameLabel}
                </label>
                <input
                  id="reg-biz"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Ex. Établissements Ndongo"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="reg-niu" className="field-label">
                  {dict.register.niuLabel}
                </label>
                <input
                  id="reg-niu"
                  type="text"
                  required
                  value={niu}
                  onChange={(e) => setNiu(e.target.value)}
                  placeholder="P012345678901B"
                  className="field-input font-mono uppercase"
                />
                <p className="field-hint">{dict.profile.niuHint}</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-activity" className="field-label">
                  {dict.register.activityLabel}
                </label>
                <input
                  id="reg-activity"
                  type="text"
                  required
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  placeholder="Ex. Commerce général"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="reg-city" className="field-label">
                  {dict.register.cityLabel}
                </label>
                <input
                  id="reg-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ex. Douala"
                  className="field-input"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="reg-office" className="field-label">
                  {dict.register.taxOfficeLabel}
                </label>
                <input
                  id="reg-office"
                  type="text"
                  required
                  value={taxOffice}
                  onChange={(e) => setTaxOffice(e.target.value)}
                  placeholder="Ex. CDI Douala 1"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="reg-regime" className="field-label">
                  {dict.register.regimeLabel}
                </label>
                <select
                  id="reg-regime"
                  value={regime}
                  onChange={(e) => setRegime(e.target.value as Regime)}
                  className="field-input"
                >
                  <option value="IGS">{getRegimeLabel(locale, "IGS")}</option>
                  <option value="REEL">{getRegimeLabel(locale, "REEL")}</option>
                </select>
              </div>
              <div>
                <label htmlFor="reg-turnover" className="field-label">
                  {dict.register.turnoverLabel}
                </label>
                <input
                  id="reg-turnover"
                  type="number"
                  min={0}
                  step={1000}
                  required
                  value={turnover}
                  onChange={(e) => setTurnover(e.target.value)}
                  placeholder="Ex. 4500000"
                  className="field-input"
                />
                {turnover ? (
                  <p className="field-hint">{formatMoney(Number(turnover) || 0, locale)}</p>
                ) : null}
              </div>
            </div>

            <button type="submit" disabled={pending} className="btn-primary">
              {pending ? dict.auth.sending : dict.register.submitInfo}
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirmRegister} className="space-y-4">
            {sandboxCode ? (
              <Alert tone="info" title={dict.auth.sandboxNotice}>
                <span className="font-mono text-base font-bold tracking-widest">
                  {sandboxCode}
                </span>
              </Alert>
            ) : null}

            <Alert tone="neutral">
              {businessName} · {niu.toUpperCase()} · {getRegimeLabel(locale, regime)} · {phone}
            </Alert>

            <div>
              <label htmlFor="reg-code" className="field-label">
                {dict.auth.codeLabel}
              </label>
              <input
                id="reg-code"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="field-input font-mono text-lg tracking-widest"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={pending} className="btn-primary">
                {pending ? dict.register.submitting : dict.register.confirmBtn}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setStep("details");
                  setError(null);
                }}
                className="btn-secondary"
              >
                {dict.common.edit}
              </button>
            </div>
          </form>
        )}

        <div className="border-t border-line pt-4 text-sm text-muted">
          {dict.auth.alreadyHaveAccount}{" "}
          <Link href={loginHref} className="link">
            {dict.auth.signIn}
          </Link>
        </div>
      </div>
    </Card>
  );
}
