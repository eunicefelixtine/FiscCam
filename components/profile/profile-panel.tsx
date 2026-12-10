"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createEstablishmentAction,
  deleteEstablishmentAction,
  inviteMemberAction,
  revokeMemberAction,
  updateProfileAction,
  updateReminderPrefsAction,
} from "@/app/actions/profile";
import { logoutAction } from "@/app/actions/auth";
import { Alert, Badge, Card, CardHeader, EmptyState } from "@/components/ui";
import { Icon } from "@/components/ui/icon";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getRegimeLabel } from "@/lib/i18n/dictionaries";
import { getRoleLabel, hasPermission } from "@/lib/domain/accounts";
import { formatDate, formatMoney } from "@/lib/domain/money";
import type {
  AccountUser,
  Establishment,
  MerchantMembership,
  MerchantProfile,
  ProfileChangeRecord,
  Regime,
  Role,
} from "@/lib/domain/types";

type TabKey = "profile" | "establishments" | "team" | "reminders";

export function ProfilePanel({
  locale,
  dict,
  effectiveRole,
  merchant,
  owner,
  establishments,
  memberships,
  history,
}: {
  locale: Locale;
  dict: Dictionary;
  effectiveRole: Role;
  merchant: MerchantProfile;
  owner: AccountUser;
  establishments: Establishment[];
  memberships: (MerchantMembership & { user: AccountUser })[];
  history: ProfileChangeRecord[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<TabKey>("profile");
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const canEditProfile = hasPermission(effectiveRole, "profile.write");
  const canEditEstablishments = hasPermission(effectiveRole, "establishments.write");
  const canEditTeam = hasPermission(effectiveRole, "team.write");
  const canEditReminders = hasPermission(effectiveRole, "reminders.write");

  // Formulaire profil
  const [name, setName] = useState(merchant.name);
  const [niu, setNiu] = useState(merchant.niu);
  const [activity, setActivity] = useState(merchant.activity);
  const [city, setCity] = useState(merchant.city);
  const [taxOffice, setTaxOffice] = useState(merchant.taxOffice);
  const [regime, setRegime] = useState<Regime>(merchant.regime);
  const [turnover, setTurnover] = useState(String(merchant.estimatedAnnualTurnover));

  // Formulaire établissement
  const [estName, setEstName] = useState("");
  const [estCode, setEstCode] = useState("");
  const [estActivity, setEstActivity] = useState(merchant.activity);
  const [estCity, setEstCity] = useState(merchant.city);
  const [estTaxOffice, setEstTaxOffice] = useState(merchant.taxOffice);
  const [estAddress, setEstAddress] = useState("");

  // Formulaire équipe
  const [memberPhone, setMemberPhone] = useState("");
  const [memberName, setMemberName] = useState("");
  const [memberRole, setMemberRole] = useState<"OWNER" | "ACCOUNTANT" | "CASHIER">("ACCOUNTANT");

  // Formulaire rappels
  const [sms, setSms] = useState(owner.reminderPreferences.sms);
  const [push, setPush] = useState(owner.reminderPreferences.push);
  const [whatsapp, setWhatsapp] = useState(owner.reminderPreferences.whatsapp);
  const [whatsappPhone, setWhatsappPhone] = useState(
    owner.reminderPreferences.whatsappPhone ?? owner.phone,
  );

  function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const res = await updateProfileAction({
        name,
        niu,
        activity,
        city,
        taxOffice,
        regime,
        estimatedAnnualTurnover: Number(turnover) || 0,
      });
      if (!res.ok) {
        const firstErr = Object.values(res.errors)[0]?.[0];
        setMessage({ tone: "danger", text: firstErr ?? res.message });
        return;
      }
      setMessage({
        tone: "success",
        text:
          res.data.changedCount > 0
            ? `${dict.common.saved} (${res.data.changedCount} ${locale === "fr" ? "champ(s) historisé(s)" : "field(s) recorded"})`
            : dict.common.saved,
      });
      router.refresh();
    });
  }

  function addEstablishment(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const res = await createEstablishmentAction({
        name: estName,
        code: estCode,
        activity: estActivity,
        city: estCity,
        taxOffice: estTaxOffice,
        address: estAddress,
        isPrimary: false,
      });
      if (!res.ok) {
        setMessage({ tone: "danger", text: Object.values(res.errors)[0]?.[0] ?? res.message });
        return;
      }
      setEstName("");
      setEstCode("");
      setEstAddress("");
      setMessage({ tone: "success", text: dict.common.saved });
      router.refresh();
    });
  }

  function removeEst(id: string) {
    setMessage(null);
    startTransition(async () => {
      const res = await deleteEstablishmentAction(id);
      if (!res.ok) {
        setMessage({ tone: "danger", text: res.message });
        return;
      }
      setMessage({ tone: "success", text: dict.common.saved });
      router.refresh();
    });
  }

  function inviteMember(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const res = await inviteMemberAction({
        phone: memberPhone,
        fullName: memberName,
        role: memberRole,
      });
      if (!res.ok) {
        setMessage({ tone: "danger", text: Object.values(res.errors)[0]?.[0] ?? res.message });
        return;
      }
      setMemberPhone("");
      setMemberName("");
      setMessage({ tone: "success", text: dict.common.saved });
      router.refresh();
    });
  }

  function revokeMember(id: string) {
    setMessage(null);
    startTransition(async () => {
      const res = await revokeMemberAction(id);
      if (!res.ok) {
        setMessage({ tone: "danger", text: res.message });
        return;
      }
      setMessage({ tone: "success", text: dict.common.saved });
      router.refresh();
    });
  }

  function savePreferences(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const res = await updateReminderPrefsAction({
        sms,
        push,
        whatsapp,
        whatsappPhone: whatsapp ? whatsappPhone : undefined,
      });
      if (!res.ok) {
        setMessage({ tone: "danger", text: Object.values(res.errors)[0]?.[0] ?? res.message });
        return;
      }
      setMessage({ tone: "success", text: dict.common.saved });
      router.refresh();
    });
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: "profile", label: dict.profile.tabProfile },
    { key: "establishments", label: `${dict.profile.tabEstablishments} (${establishments.length})` },
    { key: "team", label: `${dict.profile.tabTeam} (${memberships.filter((m) => m.status === "active").length})` },
    { key: "reminders", label: dict.profile.tabReminders },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              onClick={() => {
                setTab(item.key);
                setMessage(null);
              }}
              className={tab === item.key ? "btn-primary px-3.5 py-2 text-xs" : "btn-secondary px-3.5 py-2 text-xs"}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await logoutAction();
              router.push(`/${locale}/connexion`);
              router.refresh();
            })
          }
          className="btn-danger px-3 py-2 text-xs"
        >
          {dict.auth.logout}
        </button>
      </div>

      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}

      {tab === "profile" ? (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card>
            <CardHeader
              title={dict.profile.tabProfile}
              subtitle={`${getRoleLabel(locale, effectiveRole)} · ${getRegimeLabel(locale, merchant.regime)}`}
            />
            <form onSubmit={saveProfile} className="card-pad space-y-4">
              {!canEditProfile ? <Alert tone="warning">{dict.profile.readOnlyHint}</Alert> : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-name" className="field-label">
                    {dict.profile.businessName}
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    required
                    disabled={!canEditProfile}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="field-input"
                  />
                </div>
                <div>
                  <label htmlFor="prof-niu" className="field-label">
                    {dict.profile.niu}
                  </label>
                  <input
                    id="prof-niu"
                    type="text"
                    required
                    disabled={!canEditProfile}
                    value={niu}
                    onChange={(e) => setNiu(e.target.value)}
                    className="field-input font-mono uppercase"
                  />
                  <p className="field-hint">{dict.profile.niuHint}</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-activity" className="field-label">
                    {dict.profile.activity}
                  </label>
                  <input
                    id="prof-activity"
                    type="text"
                    required
                    disabled={!canEditProfile}
                    value={activity}
                    onChange={(e) => setActivity(e.target.value)}
                    className="field-input"
                  />
                </div>
                <div>
                  <label htmlFor="prof-city" className="field-label">
                    {dict.profile.city}
                  </label>
                  <input
                    id="prof-city"
                    type="text"
                    required
                    disabled={!canEditProfile}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="field-input"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-office" className="field-label">
                    {dict.profile.taxOffice}
                  </label>
                  <input
                    id="prof-office"
                    type="text"
                    required
                    disabled={!canEditProfile}
                    value={taxOffice}
                    onChange={(e) => setTaxOffice(e.target.value)}
                    className="field-input"
                  />
                </div>
                <div>
                  <label htmlFor="prof-regime" className="field-label">
                    {dict.profile.regime}
                  </label>
                  <select
                    id="prof-regime"
                    disabled={!canEditProfile}
                    value={regime}
                    onChange={(e) => setRegime(e.target.value as Regime)}
                    className="field-input"
                  >
                    <option value="IGS">{getRegimeLabel(locale, "IGS")}</option>
                    <option value="REEL">{getRegimeLabel(locale, "REEL")}</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="prof-turnover" className="field-label">
                  {dict.profile.turnover}
                </label>
                <input
                  id="prof-turnover"
                  type="number"
                  min={0}
                  step={1000}
                  required
                  disabled={!canEditProfile}
                  value={turnover}
                  onChange={(e) => setTurnover(e.target.value)}
                  className="field-input"
                />
                <p className="field-hint">
                  {formatMoney(Number(turnover) || 0, locale)}
                </p>
              </div>

              {canEditProfile ? (
                <button type="submit" disabled={pending} className="btn-primary">
                  {dict.profile.saveProfile}
                </button>
              ) : null}
            </form>
          </Card>

          <Card>
            <CardHeader title={dict.profile.historyTitle} subtitle={`${history.length}`} />
            {history.length === 0 ? (
              <EmptyState title={dict.profile.historyEmpty} />
            ) : (
              <ul className="divide-y divide-line">
                {history.map((entry) => (
                  <li key={entry.id} className="px-5 py-3 text-sm sm:px-6">
                    <div className="flex items-center justify-between gap-2 text-xs text-muted">
                      <span>{entry.actor}</span>
                      <time dateTime={entry.createdAt}>{formatDate(entry.createdAt, locale)}</time>
                    </div>
                    <ul className="mt-1.5 space-y-1 text-xs text-ink-soft">
                      {Object.entries(entry.changedFields).map(([field, diff]) => (
                        <li key={field}>
                          <span className="font-semibold text-ink">{field}</span> :{" "}
                          <span className="line-through text-muted">{diff.before ?? "—"}</span>{" "}
                          <Icon
                            name="arrow-right"
                            className="mx-0.5 inline size-3 align-[-1px] text-muted"
                          />{" "}
                          <span className="font-medium text-primary-dark">{diff.after ?? "—"}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      ) : null}

      {tab === "establishments" ? (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card>
            <CardHeader title={dict.profile.estTitle} subtitle={`${establishments.length}`} />
            <div className="divide-y divide-line">
              {establishments.map((est) => (
                <div key={est.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 sm:px-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-ink">{est.name}</p>
                      {est.code ? <Badge tone="neutral">{est.code}</Badge> : null}
                      {est.isPrimary ? <Badge tone="success">{dict.profile.primaryBadge}</Badge> : null}
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {est.activity} · {est.city} · {est.taxOffice}
                    </p>
                    {est.address ? <p className="mt-0.5 text-xs text-ink-soft">{est.address}</p> : null}
                  </div>
                  {canEditEstablishments && !est.isPrimary ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => removeEst(est.id)}
                      className="btn-danger px-3 py-1.5 text-xs"
                    >
                      {dict.profile.removeEst}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title={dict.profile.addEst} />
            <form onSubmit={addEstablishment} className="card-pad space-y-4">
              {!canEditEstablishments ? <Alert tone="warning">{dict.profile.readOnlyHint}</Alert> : null}
              <div>
                <label htmlFor="est-name" className="field-label">
                  {dict.profile.estName}
                </label>
                <input
                  id="est-name"
                  type="text"
                  required
                  disabled={!canEditEstablishments}
                  value={estName}
                  onChange={(e) => setEstName(e.target.value)}
                  placeholder="Ex. Boutique Bonabéri"
                  className="field-input"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="est-code" className="field-label">
                    {dict.profile.estCode}
                  </label>
                  <input
                    id="est-code"
                    type="text"
                    disabled={!canEditEstablishments}
                    value={estCode}
                    onChange={(e) => setEstCode(e.target.value)}
                    placeholder="DLA-03"
                    className="field-input"
                  />
                </div>
                <div>
                  <label htmlFor="est-city" className="field-label">
                    {dict.profile.city}
                  </label>
                  <input
                    id="est-city"
                    type="text"
                    required
                    disabled={!canEditEstablishments}
                    value={estCity}
                    onChange={(e) => setEstCity(e.target.value)}
                    className="field-input"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="est-activity" className="field-label">
                  {dict.profile.activity}
                </label>
                <input
                  id="est-activity"
                  type="text"
                  required
                  disabled={!canEditEstablishments}
                  value={estActivity}
                  onChange={(e) => setEstActivity(e.target.value)}
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="est-office" className="field-label">
                  {dict.profile.taxOffice}
                </label>
                <input
                  id="est-office"
                  type="text"
                  required
                  disabled={!canEditEstablishments}
                  value={estTaxOffice}
                  onChange={(e) => setEstTaxOffice(e.target.value)}
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="est-addr" className="field-label">
                  {dict.profile.estAddress}
                </label>
                <input
                  id="est-addr"
                  type="text"
                  disabled={!canEditEstablishments}
                  value={estAddress}
                  onChange={(e) => setEstAddress(e.target.value)}
                  className="field-input"
                />
              </div>
              {canEditEstablishments ? (
                <button type="submit" disabled={pending} className="btn-primary">
                  {dict.profile.addEst}
                </button>
              ) : null}
            </form>
          </Card>
        </div>
      ) : null}

      {tab === "team" ? (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card>
            <CardHeader title={dict.profile.teamTitle} subtitle={`${memberships.length}`} />
            <div className="divide-y divide-line">
              {memberships.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-ink">{m.user.fullName}</p>
                      <Badge tone={m.role === "OWNER" ? "success" : "info"}>
                        {getRoleLabel(locale, m.role)}
                      </Badge>
                      <Badge tone={m.status === "active" ? "neutral" : "danger"}>
                        {m.status === "active" ? dict.profile.active : dict.profile.revoked}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted">{m.user.phone}</p>
                  </div>
                  {canEditTeam && m.role !== "OWNER" && m.status === "active" ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => revokeMember(m.id)}
                      className="btn-danger px-3 py-1.5 text-xs"
                    >
                      {dict.profile.revoke}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title={dict.profile.inviteMember} />
            <form onSubmit={inviteMember} className="card-pad space-y-4">
              {!canEditTeam ? <Alert tone="warning">{dict.profile.readOnlyHint}</Alert> : null}
              <div>
                <label htmlFor="mem-phone" className="field-label">
                  {dict.profile.memberPhone}
                </label>
                <input
                  id="mem-phone"
                  type="tel"
                  required
                  disabled={!canEditTeam}
                  value={memberPhone}
                  onChange={(e) => setMemberPhone(e.target.value)}
                  placeholder="+237 677 11 22 33"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="mem-name" className="field-label">
                  {dict.profile.memberName}
                </label>
                <input
                  id="mem-name"
                  type="text"
                  required
                  disabled={!canEditTeam}
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Ex. Nadine Kamga"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="mem-role" className="field-label">
                  {dict.profile.memberRole}
                </label>
                <select
                  id="mem-role"
                  disabled={!canEditTeam}
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as "OWNER" | "ACCOUNTANT" | "CASHIER")}
                  className="field-input"
                >
                  <option value="ACCOUNTANT">{getRoleLabel(locale, "ACCOUNTANT")}</option>
                  <option value="CASHIER">{getRoleLabel(locale, "CASHIER")}</option>
                  <option value="OWNER">{getRoleLabel(locale, "OWNER")}</option>
                </select>
              </div>
              {canEditTeam ? (
                <button type="submit" disabled={pending} className="btn-primary">
                  {dict.profile.inviteMember}
                </button>
              ) : null}
            </form>
          </Card>
        </div>
      ) : null}

      {tab === "reminders" ? (
        <Card className="max-w-2xl">
          <CardHeader title={dict.profile.prefsTitle} />
          <form onSubmit={savePreferences} className="card-pad space-y-4">
            {!canEditReminders ? <Alert tone="warning">{dict.profile.readOnlyHint}</Alert> : null}

            <label className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm">
              <input
                type="checkbox"
                disabled={!canEditReminders}
                checked={sms}
                onChange={(e) => setSms(e.target.checked)}
                className="size-4 accent-primary"
              />
              <span>{dict.profile.smsEnabled}</span>
            </label>

            <label className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm">
              <input
                type="checkbox"
                disabled={!canEditReminders}
                checked={push}
                onChange={(e) => setPush(e.target.checked)}
                className="size-4 accent-primary"
              />
              <span>{dict.profile.pushEnabled}</span>
            </label>

            <label className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm">
              <input
                type="checkbox"
                disabled={!canEditReminders}
                checked={whatsapp}
                onChange={(e) => setWhatsapp(e.target.checked)}
                className="size-4 accent-primary"
              />
              <span>{dict.profile.whatsappEnabled}</span>
            </label>

            {whatsapp ? (
              <div>
                <label htmlFor="wa-phone" className="field-label">
                  {dict.profile.whatsappPhone}
                </label>
                <input
                  id="wa-phone"
                  type="tel"
                  disabled={!canEditReminders}
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                  className="field-input"
                />
              </div>
            ) : null}

            {canEditReminders ? (
              <button type="submit" disabled={pending} className="btn-primary">
                {dict.profile.savePrefs}
              </button>
            ) : null}
          </form>
        </Card>
      ) : null}
    </div>
  );
}
