import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icon";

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
  icon,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  icon?: IconName;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {icon ? (
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
            <Icon name={icon} className="size-[18px]" />
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {subtitle ? (
            <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
  tone = "hero",
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  tone?: "hero" | "plain";
}) {
  if (tone === "plain") {
    return (
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="max-w-4xl">
          {eyebrow ? (
            <p className="eyebrow mb-2 flex items-center gap-2">
              <span className="h-px w-6 bg-accent" aria-hidden />
              {eyebrow}
            </p>
          ) : null}
          <h1 className="text-[1.7rem] font-semibold leading-tight text-ink sm:text-[2rem]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 max-w-3xl text-[14.5px] leading-relaxed text-muted">
              {subtitle}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </header>
    );
  }

  return (
    <header className="relative mb-7 overflow-hidden rounded-2xl bg-primary-dark text-white shadow-[var(--shadow-card)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.85) 1px, transparent 0)",
          backgroundSize: "20px 20px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-14 -top-20 size-64 rounded-full border-[28px] border-accent/25"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 right-24 size-48 rounded-full bg-accent/10 blur-2xl"
      />
      <div className="relative flex flex-wrap items-end justify-between gap-5 px-6 py-7 sm:px-8 sm:py-9">
        <div className="max-w-3xl">
          {eyebrow ? (
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.17em] text-accent">
              <span className="h-px w-6 bg-accent" aria-hidden />
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-2 text-[1.7rem] font-semibold leading-tight sm:text-[2.1rem]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-white/75">
              {subtitle}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </header>
  );
}

const badgeTones = {
  neutral: "bg-canvas-deep text-ink-soft",
  success: "bg-primary-soft text-primary-dark",
  warning: "bg-accent-soft text-accent-ink",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
} as const;

export type BadgeTone = keyof typeof badgeTones;

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: BadgeTone;
}) {
  return (
    <span className={`badge ${badgeTones[tone]}`}>
      <span
        className={`size-1.5 rounded-full ${
          tone === "success"
            ? "bg-primary"
            : tone === "warning"
              ? "bg-accent"
              : tone === "danger"
                ? "bg-danger"
                : tone === "info"
                  ? "bg-info"
                  : "bg-muted/60"
        }`}
        aria-hidden
      />
      {children}
    </span>
  );
}

const alertStyles = {
  info: { box: "border-info/20 bg-info-soft/70 text-info", icon: "info" as IconName },
  warning: {
    box: "border-accent/35 bg-accent-soft/80 text-accent-ink",
    icon: "alert-triangle" as IconName,
  },
  danger: {
    box: "border-danger/20 bg-danger-soft/80 text-danger",
    icon: "alert-triangle" as IconName,
  },
  success: {
    box: "border-primary/20 bg-primary-soft/80 text-primary-dark",
    icon: "check-circle" as IconName,
  },
  neutral: { box: "border-line bg-canvas text-ink-soft", icon: "info" as IconName },
} as const;

export function Alert({
  tone = "info",
  title,
  children,
}: {
  tone?: keyof typeof alertStyles;
  title?: ReactNode;
  children?: ReactNode;
}) {
  const style = alertStyles[tone];
  return (
    <div
      className={`flex gap-3 rounded-xl border px-4 py-3.5 text-sm ${style.box}`}
      role="note"
    >
      <Icon name={style.icon} className="mt-0.5 size-[18px] shrink-0" />
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? (
          <div className={title ? "mt-1 leading-relaxed" : "leading-relaxed"}>
            {children}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon = "search",
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: IconName;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div
        className="mb-4 grid size-12 place-items-center rounded-xl border border-line bg-canvas text-muted"
        aria-hidden
      >
        <Icon name={icon} className="size-6" />
      </div>
      <p className="font-semibold text-ink">{title}</p>
      {description ? (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone = "neutral",
  icon,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  tone?: BadgeTone;
  icon?: IconName;
}) {
  return (
    <div className="card card-pad">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
          {label}
        </p>
        {icon ? (
          <span
            className={`grid size-8 shrink-0 place-items-center rounded-lg ${
              tone === "danger"
                ? "bg-danger-soft text-danger"
                : tone === "warning"
                  ? "bg-accent-soft text-accent-ink"
                  : tone === "info"
                    ? "bg-info-soft text-info"
                    : "bg-primary-soft text-primary"
            }`}
            aria-hidden
          >
            <Icon name={icon} className="size-4" />
          </span>
        ) : null}
      </div>
      <p
        className={`mt-3 text-[1.4rem] font-semibold leading-none tracking-tight ${
          tone === "danger"
            ? "text-danger"
            : tone === "warning"
              ? "text-accent-ink"
              : "text-ink"
        }`}
      >
        {value}
      </p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-muted">{hint}</p> : null}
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

export function BackLink({
  href,
  children,
  className = "mb-4",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-primary ${className}`}
    >
      <Icon name="arrow-left" className="size-4" />
      {children}
    </Link>
  );
}

export function SectionLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-dark"
      href={href}
    >
      {children}
      <Icon name="chevron-right" className="size-4" />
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
        className="mx-auto mb-4 grid size-12 place-items-center rounded-xl border border-danger/15 bg-danger-soft text-danger"
        aria-hidden
      >
        <Icon name="lock" className="size-6" />
      </div>
      <h1 className="text-xl font-semibold text-ink">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
      <div className="mt-5 flex justify-center">
        <Link href={ctaHref} className="btn-primary">
          {ctaLabel}
        </Link>
      </div>
    </Card>
  );
}
