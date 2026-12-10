import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary, getRegimeLabel } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";
import { getCurrentSession } from "@/lib/auth/session";
import { listRuleSets } from "@/lib/store/repository";
import { Badge, Card, Disclaimer, SectionLink } from "@/components/ui";
import { Illustration } from "@/components/illustrations";
import { formatDate } from "@/lib/domain/money";
import { nextDeadline } from "@/lib/domain/tax";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).home.browserTitle };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return null;
  const dict = getDictionary(locale);
  const [ruleSets, sessionCtx] = await Promise.all([listRuleSets(), getCurrentSession()]);
  const active = ruleSets.filter((rules) => rules.status === "published")[0] ?? ruleSets[0];

  const isAdmin = sessionCtx?.effectiveRole === "ADMIN";
  const isSignedIn = Boolean(sessionCtx);

  const modules = [
    ...(isSignedIn && !isAdmin
      ? [
          {
            title: dict.home.cardObligationsTitle,
            text: dict.home.cardObligationsText,
            href: `/${locale}/obligations`,
            tone: "bg-primary-soft text-primary-dark",
            mark: "✓",
          },
          {
            title: dict.home.cardProfileTitle,
            text: dict.home.cardProfileText,
            href: `/${locale}/profil`,
            tone: "bg-info-soft text-info",
            mark: "☺",
          },
          {
            title: dict.home.cardOperationsTitle,
            text: dict.home.cardOperationsText,
            href: `/${locale}/operations`,
            tone: "bg-accent-soft text-[#6b4f00]",
            mark: "↕",
          },
          {
            title: dict.home.cardInvoicesTitle,
            text: dict.home.cardInvoicesText,
            href: `/${locale}/factures`,
            tone: "bg-info-soft text-info",
            mark: "№",
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            title: dict.home.cardAdminTitle,
            text: dict.home.cardAdminText,
            href: `/${locale}/admin/comptes`,
            tone: "bg-danger-soft text-danger",
            mark: "⚙",
          },
        ]
      : []),
    {
      title: dict.home.cardSimulateTitle,
      text: dict.home.cardSimulateText,
      href: `/${locale}/simulateur`,
      tone: "bg-primary-soft text-primary-dark",
      mark: "%",
    },
    {
      title: dict.home.cardHelpTitle,
      text: dict.home.cardHelpText,
      href: `/${locale}/fiches`,
      tone: "bg-canvas text-ink-soft",
      mark: "?",
    },
  ];

  const primaryCtaHref = !isSignedIn
    ? `/${locale}/connexion`
    : isAdmin
      ? `/${locale}/admin/comptes`
      : `/${locale}/obligations`;
  const primaryCtaLabel = !isSignedIn
    ? dict.auth.signIn
    : isAdmin
      ? dict.nav.adminAccounts
      : dict.home.ctaGuide;

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-primary via-primary to-primary-dark px-6 py-8 text-white sm:px-10 sm:py-12">
        <div className="absolute inset-0 z-0">
          <Illustration illustration="homeHero" className="w-full h-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-black/40 z-10" />
        <div className="relative z-20">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
            {dict.home.eyebrow}
          </p>
          <h1 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight sm:text-4xl">
            {dict.home.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
            {dict.home.subtitle}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={primaryCtaHref} className="btn bg-white text-primary-dark hover:bg-white/90">
              {primaryCtaLabel}
            </Link>
            {!isSignedIn ? (
              <Link
                href={`/${locale}/inscription`}
                className="btn border border-white/40 bg-white/10 text-white hover:bg-white/20"
              >
                {dict.auth.signUp}
              </Link>
            ) : null}
            <Link
              href={`/${locale}/simulateur`}
              className="btn border border-white/30 text-white hover:bg-white/10"
            >
              {dict.home.ctaSimulate}
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-xs text-white/70">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden />
              {dict.disclaimer.badge}
            </span>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="card-pad">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {dict.home.rulesTitle}
          </p>
          {active ? (
            <>
              <p className="mt-2 text-lg font-semibold">
                {active.year} · v{active.version}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge tone={active.status === "published" ? "success" : "warning"}>
                  {dict.adminRules.statusLabels[active.status]}
                </Badge>
                <Badge tone="neutral">{dict.adminRules.sourceDate} {formatDate(active.sourceDate, locale)}</Badge>
              </div>
              <p className="mt-3 line-clamp-2 text-xs text-muted">{active.source}</p>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted">{dict.home.noRules}</p>
          )}
        </Card>

        <Card className="card-pad">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {dict.home.nextDeadlinesTitle}
          </p>
          {active ? (
            <ul className="mt-2 space-y-1.5 text-sm text-ink-soft">
              {(["IGS", "REEL"] as const).map((regime) => {
                const deadline = nextDeadline(active, regime, new Date());
                return (
                  <li key={regime} className="flex items-center justify-between gap-2">
                    <span className="truncate">{getRegimeLabel(locale, regime)}</span>
                    <span className="whitespace-nowrap font-semibold text-ink">
                      {deadline ? formatDate(deadline.toISOString(), locale) : "—"}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </Card>

        <Card className="card-pad">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {dict.home.parametersTitle}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-ink-soft">
            <li>
              TVA : <span className="font-semibold text-ink">{active ? `${(active.tvaRate * 100).toFixed(2)} %` : "—"}</span>
            </li>
            <li>
              {dict.adminRules.graceDays} :{" "}
              <span className="font-semibold text-ink">{active?.penalties.graceDays ?? "—"}</span>
            </li>
            <li>
              {dict.adminRules.monthlyRate} :{" "}
              <span className="font-semibold text-ink">
                {active ? `${(active.penalties.monthlyRate * 100).toFixed(2)} %` : "—"}
              </span>
            </li>
          </ul>
        </Card>
      </div>

      {active && active.status !== "published" ? (
        <Disclaimer title={dict.disclaimer.badge}>{dict.disclaimer.provisional}</Disclaimer>
      ) : null}

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{dict.home.modulesTitle}</h2>
            <p className="text-sm text-muted">{dict.home.modulesSubtitle}</p>
          </div>
          <SectionLink href={`/${locale}/aide`}>{dict.nav.aide}</SectionLink>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((module) => (
            <Link
              key={module.href}
              href={module.href}
              className="card group flex flex-col gap-3 p-5 transition-transform hover:-translate-y-0.5"
            >
              <span className={`grid size-10 place-items-center rounded-xl text-lg font-semibold ${module.tone}`} aria-hidden>
                {module.mark}
              </span>
              <div>
                <h3 className="font-semibold text-ink">{module.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{module.text}</p>
              </div>
              <span className="mt-auto text-sm font-semibold text-primary">
                {dict.home.open} →
              </span>
            </Link>
          ))}
        </div>
      </section>

    </div>
  );
}
