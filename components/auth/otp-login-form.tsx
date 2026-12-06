"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  demoSwitchAction,
  logoutAction,
  requestOtpAction,
  verifyOtpAction,
} from "@/app/actions/auth";
import { Alert, Badge, Card, CardHeader } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Role } from "@/lib/domain/types";
import { getRoleLabel } from "@/lib/domain/accounts";

interface DemoAccountItem {
  id: string;
  fullName: string;
  phone: string;
  role: Role;
  city: string;
}

export function OtpLoginForm({
  locale,
  dict,
  nextPath = null,
  currentSession,
  demoAccounts,
}: {
  locale: Locale;
  dict: Dictionary;
  nextPath?: string | null;
  currentSession: { fullName: string; phone: string; role: Role } | null;
  demoAccounts: DemoAccountItem[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("+237 670 00 00 01");
  const [code, setCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [city, setCity] = useState("Douala");
  const [isNewUser, setIsNewUser] = useState(false);
  const [sandboxCode, setSandboxCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await requestOtpAction({ phone });
      if (!res.ok) {
        setError(res.errors.phone?.[0] ?? res.message);
        return;
      }
      setPhone(res.data.phone);
      setIsNewUser(res.data.isNewUser);
      setSandboxCode(res.data.sandboxCode ?? null);
      if (res.data.sandboxCode) setCode(res.data.sandboxCode);
      setStep("code");
    });
  }

  function resolveDestination(role: string): string {
    if (nextPath) {
      const isAdminPath = nextPath.includes("/admin");
      if (!isAdminPath || role === "ADMIN") {
        return nextPath;
      }
    }
    return role === "ADMIN" ? `/${locale}/admin/comptes` : `/${locale}/profil`;
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await verifyOtpAction({
        phone,
        code,
        fullName: isNewUser ? fullName : undefined,
        city: isNewUser ? city : undefined,
      });
      if (!res.ok) {
        setError(
          res.errors.code?.[0] ?? res.errors.phone?.[0] ?? res.message,
        );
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

  function handleDemoLogin(userId: string) {
    setError(null);
    startTransition(async () => {
      const res = await demoSwitchAction(userId);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      router.push(resolveDestination(res.data.role));
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <Card>
        <CardHeader
          title={dict.auth.title}
          subtitle={dict.auth.subtitle}
        />
        <div className="card-pad space-y-5">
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
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+237 670 00 00 01"
                  className="field-input"
                />
                <p className="field-hint">{dict.auth.phoneHint}</p>
              </div>
              <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">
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
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  className="field-input font-mono text-lg tracking-widest"
                />
              </div>

              {isNewUser ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="otp-fullname" className="field-label">
                      {dict.auth.fullNameLabel}
                    </label>
                    <input
                      id="otp-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ex. Paul Biyong"
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="otp-city" className="field-label">
                      {dict.auth.cityLabel}
                    </label>
                    <input
                      id="otp-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Douala"
                      className="field-input"
                    />
                  </div>
                </div>
              ) : null}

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
        </div>
      </Card>

      <Card>
        <CardHeader
          title={dict.auth.demoTitle}
          subtitle={dict.auth.demoSubtitle}
        />
        <div className="card-pad space-y-3">
          {demoAccounts.map((acc) => (
            <div
              key={acc.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas/50 px-4 py-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-ink">{acc.fullName}</p>
                  <Badge tone={acc.role === "ADMIN" ? "danger" : acc.role === "OWNER" ? "success" : "info"}>
                    {getRoleLabel(locale, acc.role)}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  {acc.phone} · {acc.city}
                </p>
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => handleDemoLogin(acc.id)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {dict.auth.signIn}
              </button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
