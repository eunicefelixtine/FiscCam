import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary, getRegimeLabel } from "@/lib/i18n/dictionaries";
import { requirePageSession } from "@/lib/auth/session";
import { getObligationDetail } from "@/lib/store/repository";
import { formatDate, formatMoney, formatPercent } from "@/lib/domain/money";
import {
  AccessDenied,
  Alert,
  Badge,
  Card,
  CardHeader,
  Disclaimer,
  EmptyState,
  PageHeader,
  Stat,
} from "@/components/ui";
import { STATUS_TONE } from "@/components/obligations/obligations-panel";
import { Icon } from "@/components/ui/icon";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale)) return {};
  const detail = await getObligationDetail(id);
  return {
    title: detail
      ? locale === "fr"
        ? detail.obligation.titleFr
        : detail.obligation.titleEn
      : getDictionary(locale).obligations.title,
  };
}

export default async function ObligationDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const sessionCtx = await requirePageSession(locale, `/${locale}/obligations/${id}`);
  const detail = await getObligationDetail(id);

  if (!detail) notFound();

  if (
    sessionCtx.effectiveRole !== "ADMIN" &&
    detail.obligation.merchantId !== sessionCtx.merchant?.id
  ) {
    return (
      <AccessDenied
        title={dict.accessDenied.title}
        description={dict.accessDenied.description}
        ctaHref={`/${locale}/obligations`}
        ctaLabel={dict.accessDenied.cta}
      />
    );
  }

  const { obligation, establishment, payments, reminders } = detail;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={dict.obligations.title}
        title={locale === "fr" ? obligation.titleFr : obligation.titleEn}
        subtitle={`${obligation.periodLabel} · ${getRegimeLabel(locale, obligation.regime)}${establishment ? ` · ${establishment.name}` : ""}`}
        action={
          <Link href={`/${locale}/obligations`} className="btn-secondary">
            <Icon name="arrow-left" className="size-4" />
            {dict.common.back}
          </Link>
        }
      />

      <Disclaimer title={dict.disclaimer.badge}>
        {dict.disclaimer.text}
        {obligation.ruleSource ? (
          <p className="mt-1 text-xs">
            {dict.simulateur.reference} : {obligation.ruleSource} (
            {obligation.ruleSourceDate ? formatDate(obligation.ruleSourceDate, locale) : "—"})
          </p>
        ) : null}
      </Disclaimer>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={dict.obligations.estimatedAmount} value={formatMoney(obligation.estimatedAmount, locale)} />
        <Stat label={dict.obligations.paidAmount} value={formatMoney(obligation.paidAmount, locale)} tone="success" />
        <Stat label={dict.obligations.remainingAmount} value={formatMoney(obligation.remainingAmount, locale)} />
        <Card className="card-pad">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">{dict.common.status}</p>
          <div className="mt-2">
            <Badge tone={STATUS_TONE[obligation.status]}>
              {dict.obligations.statuses[obligation.status]}
            </Badge>
          </div>
          <p className="mt-2 text-xs text-muted">
            {dict.obligations.dueDate} : {formatDate(obligation.dueDate, locale)}
          </p>
        </Card>
      </div>

      {obligation.penalty ? (
        <Card>
          <CardHeader
            title={dict.obligations.detailPenaltyTitle}
            subtitle={`${obligation.penalty.source} (${formatDate(obligation.penalty.sourceDate, locale)})`}
          />
          <div className="card-pad space-y-3">
            <Alert tone={obligation.penalty.penaltyAmount > 0 ? "danger" : "warning"}>
              {locale === "fr"
                ? `Retard constaté de ${obligation.penalty.overdueDays} jour(s) (délai de grâce : ${obligation.penalty.graceDays} jours). Pénalité indicative estimée à ${formatMoney(obligation.penalty.penaltyAmount, locale)} (${obligation.penalty.chargeableMonths} mois facturable(s) à ${formatPercent(obligation.penalty.monthlyRate, locale)}/mois, plafond ${formatPercent(obligation.penalty.maxRate, locale)}).`
                : `Overdue by ${obligation.penalty.overdueDays} day(s) (grace period: ${obligation.penalty.graceDays} days). Indicative penalty estimated at ${formatMoney(obligation.penalty.penaltyAmount, locale)} (${obligation.penalty.chargeableMonths} chargeable month(s) at ${formatPercent(obligation.penalty.monthlyRate, locale)}/month, cap ${formatPercent(obligation.penalty.maxRate, locale)}).`}
            </Alert>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={dict.obligations.detailPaymentsTitle} subtitle={`${payments.length}`} />
          {payments.length === 0 ? (
            <EmptyState title={dict.obligations.detailPaymentsEmpty} />
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>{dict.common.date}</th>
                    <th>{dict.common.amount}</th>
                    <th>Mode / Ref</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="text-xs">{formatDate(p.date, locale)}</td>
                      <td className="font-semibold text-ink">{formatMoney(p.amount, locale)}</td>
                      <td className="text-xs">
                        {p.method ?? "—"} {p.reference ? `· ${p.reference}` : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title={dict.obligations.detailRemindersTitle} subtitle={`${reminders.length}`} />
          {reminders.length === 0 ? (
            <EmptyState title={dict.calendar.logsEmpty} />
          ) : (
            <ul className="divide-y divide-line">
              {reminders.map((r) => (
                <li key={r.id} className="px-5 py-3 text-sm sm:px-6">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={r.status === "sent" ? "success" : "danger"}>
                      {r.tier} · {r.channel.toUpperCase()}
                    </Badge>
                    <time className="text-xs text-muted">{formatDate(r.sentAt, locale)}</time>
                  </div>
                  <p className="mt-1.5 text-xs text-ink-soft">
                    {locale === "fr" ? r.messageFr : r.messageEn}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
