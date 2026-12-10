"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  logoutAction,
  requestLoginOtpAction,
  verifyLoginOtpAction,
} from "@/app/actions/auth";
import { Alert, Card } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Role } from "@/lib/domain/types";
import { getRoleLabel } from "@/lib/domain/accounts";

export function OtpLoginForm({
  locale,
  dict,
  nextPath = null,
  currentSession,
}: {
  locale: Locale;
  dict: Dictionary;
  nextPath?: string | null;
  currentSession: { fullName: string; phone: string; role: Role } | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sandboxCode, setSandboxCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function resolveDestination(role: string): string {
    if (nextPath) {
      const isAdminPath = nextPath.includes("/admin");
      if (!isAdminPath || role === "ADMIN") {
        return nextPath;
      }
    }
    return role === "ADMIN" ? `/${locale}/admin/comptes` : `/${locale}/profil`;
  }

  function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await requestLoginOtpAction({ phone });
      if (!res.ok) {
        setError(res.errors.phone?.[0] ?? res.message);
        return;
      }
      setPhone(res.data.phone);
      setSandboxCode(res.data.sandboxCode ?? null);
      setStep("code");
    });
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await verifyLoginOtpAction({ phone, code });
      if (!res.ok) {
        setError(res.errors.code?.[0] ?? res.errors.phone?.[0] ?? res.message);
        return;
      }
      setSuccess(
        locale === "fr"
          ? "Connexion réussie. Redirection…"
          : "Signed in successfully. Redirecting…",
      );
      router.push(resolveDestination(res.data.role));
      router.refresh();
    });
  }

  const registerHref = nextPath
    ? `/${locale}/inscription?next=${encodeURIComponent(nextPath)}`
    : `/${locale}/inscription`;

  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <div className="card-pad space-y-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <span className="text-xs font-medium text-muted">
              {locale === "fr"
                ? `Étape ${step === "phone" ? "1" : "2"} sur 2`
                : `Step ${step === "phone" ? "1" : "2"} of 2`}
            </span>
            <span className="flex gap-1" aria-hidden>
              <span className="h-1 w-8 rounded-full bg-primary" />
              <span
                className={`h-1 w-8 rounded-full ${step === "code" ? "bg-primary" : "bg-line"}`}
              />
            </span>
          </div>

          {currentSession ? (
            <Alert tone="success" title={dict.auth.connectedAs}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>
                  {currentSession.fullName} ({currentSession.phone}) —{" "}
                  <strong>{getRoleLabel(locale, currentSession.role)}</strong>
                </span>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await logoutAction();
                      router.refresh();
                    })
                  }
                  className="btn-danger px-3 py-1.5 text-xs"
                >
                  {dict.auth.logout}
                </button>
              </div>
            </Alert>
          ) : null}

          {error ? <Alert tone="danger">{error}</Alert> : null}
          {success ? <Alert tone="success">{success}</Alert> : null}

          {step === "phone" ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label htmlFor="otp-phone" className="field-label">
                  {dict.auth.phoneLabel}
                </label>
                <input
                  id="otp-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+237 6XX XX XX XX"
                  className="field-input"
                />
                <p className="field-hint">{dict.auth.phoneHint}</p>
              </div>
              <button type="submit" disabled={pending} className="btn-primary w-full">
                {pending ? dict.auth.sending : dict.auth.sendCode}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {sandboxCode ? (
                <Alert tone="info" title={dict.auth.sandboxNotice}>
                  <span className="font-mono text-base font-bold tracking-widest">
                    {sandboxCode}
                  </span>
                </Alert>
              ) : null}

              <div>
                <label htmlFor="otp-code" className="field-label">
                  {dict.auth.codeLabel}
                </label>
                <input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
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
                  {pending ? dict.auth.verifying : dict.auth.verifyCode}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setStep("phone");
                    setError(null);
                  }}
                  className="btn-secondary"
                >
                  {dict.auth.changePhone}
                </button>
              </div>
            </form>
          )}

          <div className="border-t border-line pt-4 text-sm text-muted">
            {dict.auth.noAccountPrompt}{" "}
            <Link href={registerHref} className="link">
              {dict.auth.signUp}
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
