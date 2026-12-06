import Link from "next/link";
import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={`card ${className}`}>{children}</section>;
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
      <div>
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-sm text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        {eyebrow ? (
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">{title}</h1>
        {subtitle ? <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </header>
  );
}

const badgeTones = {
  neutral: "bg-canvas text-ink-soft",
  success: "bg-primary-soft text-primary-dark",
  warning: "bg-accent-soft text-[#7a5b00]",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
} as const;

export type BadgeTone = keyof typeof badgeTones;

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: BadgeTone }) {
  return <span className={`badge ${badgeTones[tone]}`}>{children}</span>;
}

const alertTones = {
  info: "border-info/25 bg-info-soft text-info",
  warning: "border-accent/40 bg-accent-soft text-[#6b4f00]",
  danger: "border-danger/25 bg-danger-soft text-danger",
  success: "border-primary/25 bg-primary-soft text-primary-dark",
  neutral: "border-line bg-canvas text-ink-soft",
} as const;

export function Alert({
  tone = "info",
  title,
  children,
}: {
  tone?: keyof typeof alertTones;
  title?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${alertTones[tone]}`} role="note">
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? <div className={title ? "mt-1" : ""}>{children}</div> : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <div className="mb-1 grid size-11 place-items-center rounded-full bg-canvas text-lg" aria-hidden>
        ⌕
      </div>
      <p className="font-semibold text-ink">{title}</p>
      {description ? <p className="max-w-md text-sm text-muted">{description}</p> : null}
      {action}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  tone?: BadgeTone;
}) {
  return (
    <div className="card card-pad">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${tone === "danger" ? "text-danger" : "text-ink"}`}>
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function Disclaimer({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <Alert tone="warning" title={title}>
      {children}
    </Alert>
  );
}

export function SectionLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className="link text-sm" href={href}>
      {children} →
    </Link>
  );
}

export function AccessDenied({
  title,
  description,
  ctaHref,
  ctaLabel,
}: {
  title: ReactNode;
  description: ReactNode;
  ctaHref: string;
  ctaLabel: ReactNode;
}) {
  return (
    <Card className="card-pad mx-auto max-w-xl text-center">
      <div
        className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-danger-soft text-lg font-bold text-danger"
        aria-hidden
      >
        !
      </div>
      <h1 className="text-xl font-semibold text-ink">{title}</h1>
      <p className="mt-2 text-sm text-muted">{description}</p>
      <div className="mt-5 flex justify-center">
        <Link href={ctaHref} className="btn-primary">
          {ctaLabel}
        </Link>
      </div>
    </Card>
  );
}
