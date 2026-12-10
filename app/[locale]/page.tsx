import Image from "next/image";
import Link from "next/link";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocale } from "@/lib/i18n/config";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getCurrentSession } from "@/lib/auth/session";
import { listObligationsWithStatus, type SessionContext } from "@/lib/store/repository";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { Icon, type IconName } from "@/components/ui/icon";
import { HeroSlider } from "@/components/landing/hero-slider";
import { formatDate, formatMoney } from "@/lib/domain/money";

export const dynamic = "force-dynamic";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return null;
  const dict = getDictionary(locale);
  const sessionCtx = await getCurrentSession();

  if (sessionCtx) {
    return <Dashboard locale={locale} dict={dict} session={sessionCtx} />;
  }

  return <Landing locale={locale} dict={dict} />;
}

function SectionHeading({
  id,
  title,
  subtitle,
  tone = "dark",
}: {
  id: string;
  title: string;
  subtitle?: string;
  tone?: "dark" | "light";
}) {
  return (
    <div className="mb-5 max-w-2xl">
      <h2
        id={id}
        className={`text-xl font-semibold sm:text-2xl ${tone === "light" ? "text-white" : "text-ink"}`}
      >
        {title}
      </h2>
      {subtitle ? (
        <p
          className={`mt-1.5 text-sm leading-relaxed ${
            tone === "light" ? "text-white/70" : "text-muted"
          }`}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

function Landing({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const p = (path: string) => `/${locale}${path}`;
  const l = dict.landing;
  const fr = locale === "fr";

  const problemIcons: IconName[] = ["help", "clock", "receipt", "book"];
  const benefitIcons: IconName[] = ["scale", "calendar", "folder", "assistant"];
  const stepIcons: IconName[] = ["user", "edit", "clipboard-check"];
  const pathIcons: IconName[] = ["calculator", "building", "help"];
  const pathHrefs = [p("/simulateur"), p("/inscription"), p("/aide")];
  const pathPhotos = [
    "/images/calcul-bureau.jpg",
    "/images/marche-commercante.jpg",
    "/images/boutique-interieur.jpg",
  ];

  const quickFacts = [
    {
      icon: "scale" as IconName,
      title: fr ? "Barème officiel" : "Official scale",
      text: fr ? "Loi de finances 2024, 10 classes IGS." : "2024 finance law, 10 IGS brackets.",
    },
    {
      icon: "calculator" as IconName,
      title: fr ? "IGS et régime réel" : "IGS and actual regime",
      text: fr ? "Deux régimes, des échéances adaptées." : "Two regimes, tailored deadlines.",
    },
    {
      icon: "shield" as IconName,
      title: fr ? "Données privées" : "Private data",
      text: fr ? "Vos informations restent sur ce serveur." : "Your information stays on this server.",
    },
  ];

  return (
    <div className="space-y-10 pb-2 sm:space-y-12">
      <HeroSlider
        slides={l.slides}
        primaryHrefs={[p("/simulateur"), p("/inscription"), p("/inscription")]}
        secondaryHrefs={[p("/inscription"), p("/aide"), p("/fiches")]}
        labels={{
          slideNav: l.slideNav,
          previous: l.previous,
          next: l.next,
          pause: l.pause,
          play: l.play,
        }}
      />

      <section aria-label={fr ? "Points clés" : "Key points"}>
        <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
          {quickFacts.map((fact) => (
            <div key={fact.title} className="flex items-start gap-3 bg-surface px-5 py-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                <Icon name={fact.icon} className="size-[18px]" />
              </span>
              <div>
                <p className="text-[13.5px] font-semibold text-ink">{fact.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{fact.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="landing-problems" className="grid items-stretch gap-6 lg:grid-cols-[1.02fr_0.98fr] lg:gap-9">
        <div className="relative min-h-[340px] overflow-hidden rounded-2xl">
          <Image
            src="/images/marche-animation.jpg"
            alt={
              fr
                ? "Marché camerounais animé avec ses vendeuses et ses étals"
                : "Busy Cameroonian market with vendors and stalls"
            }
            fill
            sizes="(min-width: 1024px) 700px, 100vw"
            className="object-cover"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-primary-dark/90 via-primary-dark/35 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.17em] text-accent">
              {fr ? "La réalité du terrain" : "The reality on the ground"}
            </p>
            <p className="mt-2 max-w-md text-xl font-semibold leading-snug sm:text-2xl">
              {fr
                ? "Des journées bien remplies, des échéances faciles à oublier."
                : "Busy days, easy-to-forget deadlines."}
            </p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/75">
              {fr
                ? "FiscCam a été pensé avec le quotidien des commerçants : peu de temps, une connexion inégale et des règles difficiles à lire."
                : "FiscCam is designed around traders' reality: little time, uneven connectivity and hard-to-read rules."}
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center">
          <SectionHeading id="landing-problems" title={l.problemsTitle} subtitle={l.problemsSubtitle} />
          <div className="grid gap-3 sm:grid-cols-2">
            {l.problems.map((problem, index) => (
              <div
                key={problem.title}
                className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-primary/30"
              >
                <span className="grid size-8 place-items-center rounded-lg bg-accent-soft text-accent-ink">
                  <Icon name={problemIcons[index]} className="size-4" />
                </span>
                <h3 className="mt-3 text-[14px] font-semibold leading-snug text-ink">
                  {problem.title}
                </h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{problem.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden rounded-2xl bg-primary-dark text-white">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
          <div className="px-6 py-9 sm:px-9 sm:py-11">
            <SectionHeading
              id="landing-benefits"
              title={l.benefitsTitle}
              subtitle={l.benefitsSubtitle}
              tone="light"
            />
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {l.benefits.map((benefit, index) => (
                <div key={benefit.title}>
                  <span className="inline-flex items-center gap-2.5">
                    <Icon name={benefitIcons[index]} className="size-5 text-accent" />
                    <h3 className="text-[14px] font-semibold text-white">{benefit.title}</h3>
                  </span>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/70">
                    {benefit.text}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link href={p("/simulateur")} className="btn bg-accent text-primary-dark hover:bg-accent/90">
                {l.finalSecondary}
                <Icon name="arrow-right" className="size-4" />
              </Link>
              <Link
                href={p("/inscription")}
                className="btn border border-white/30 text-white hover:bg-white/10"
              >
                {l.finalPrimary}
              </Link>
            </div>
          </div>
          <div className="relative min-h-[300px] lg:min-h-full">
            <Image
              src="/images/boutique-commercant.jpg"
              alt={
                fr
                  ? "Commerçant dans sa boutique de quartier"
                  : "Shop owner inside his neighbourhood store"
              }
              fill
              sizes="(min-width: 1024px) 620px, 100vw"
              className="object-cover object-[50%_30%]"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-r from-primary-dark via-primary-dark/20 to-transparent lg:from-primary-dark/90 lg:via-primary-dark/10"
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="landing-how">
        <SectionHeading id="landing-how" title={l.howTitle} subtitle={l.howSubtitle} />
        <ol className="grid gap-4 md:grid-cols-3">
          {l.steps.map((step, index) => (
            <li key={step.title} className="rounded-xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-lg bg-primary-soft text-primary">
                  <Icon name={stepIcons[index]} className="size-5" />
                </span>
                <span className="text-2xl font-semibold tabular-nums text-line-strong">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-4 font-semibold text-ink">{step.title}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="landing-paths">
        <SectionHeading id="landing-paths" title={l.pathsTitle} subtitle={l.pathsSubtitle} />
        <div className="grid gap-4 md:grid-cols-3">
          {l.paths.map((path, index) => (
            <Card key={path.title} className="group flex flex-col overflow-hidden">
              <div className="relative aspect-[16/10] overflow-hidden">
                <Image
                  src={pathPhotos[index]}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 430px, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-t from-primary-dark/55 to-transparent"
                />
                <span className="absolute left-4 top-4 grid size-9 place-items-center rounded-lg bg-white/95 text-primary shadow-sm">
                  <Icon name={pathIcons[index]} className="size-[18px]" />
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-semibold text-ink">{path.title}</h3>
                <p className="mt-1 flex-1 text-[13px] leading-relaxed text-muted">{path.text}</p>
                <div className="mt-4">
                  {pathHrefs[index] === p("/aide") ? (
                    <Link href={pathHrefs[index]} className="btn-secondary btn-sm">
                      {path.cta}
                      <Icon name="arrow-right" className="size-4" />
                    </Link>
                  ) : (
                    <Link href={pathHrefs[index]} className="btn-primary btn-sm">
                      {path.cta}
                      <Icon name="arrow-right" className="size-4" />
                    </Link>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="landing-limits"
        className="rounded-2xl border border-accent/30 bg-accent-soft/60 p-6 sm:p-8"
      >
        <div className="max-w-3xl">
          <p className="eyebrow flex items-center gap-2 text-accent-ink">
            <Icon name="info" className="size-4" />
            {l.limitsTitle}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{l.limitsSubtitle}</p>
        </div>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {l.limits.map((limit) => (
            <li key={limit} className="flex gap-2.5 text-[13px] leading-relaxed text-ink-soft">
              <Icon name="alert-triangle" className="mt-0.5 size-4 shrink-0 text-accent-ink" />
              {limit}
            </li>
          ))}
        </ul>
      </section>

      <section className="relative overflow-hidden rounded-2xl">
        <Image
          src="/images/marche-animation.jpg"
          alt=""
          fill
          sizes="(min-width: 1440px) 1400px, 100vw"
          className="object-cover"
        />
        <div aria-hidden className="absolute inset-0 bg-primary-dark/85" />
        <div className="relative flex flex-wrap items-center justify-between gap-6 px-6 py-9 text-white sm:px-10 sm:py-12">
          <div className="max-w-xl">
            <h2 className="text-2xl font-semibold sm:text-3xl">{l.finalTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/75">{l.finalText}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href={p("/inscription")} className="btn bg-accent text-primary-dark hover:bg-accent/90">
              {l.finalPrimary}
              <Icon name="arrow-right" className="size-4" />
            </Link>
            <Link
              href={p("/simulateur")}
              className="btn border border-white/35 text-white hover:bg-white/10"
            >
              {l.finalSecondary}
            </Link>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-2 border-t border-line pt-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2.5">
          <Icon name="info" className="mt-px size-3.5 shrink-0" />
          {dict.home.demoNotice}
        </p>
        <p className="shrink-0 text-muted/80">
          {fr ? "Photographies : Unsplash" : "Photography: Unsplash"}
        </p>
      </div>
    </div>
  );
}

async function Dashboard({
  locale,
  dict,
  session,
}: {
  locale: Locale;
  dict: Dictionary;
  session: SessionContext;
}) {
  const p = (path: string) => `/${locale}${path}`;
  const isAdmin = session.effectiveRole === "ADMIN";
  const obligations = session.merchant
    ? await listObligationsWithStatus(session.merchant.id)
    : [];
  const open = obligations
    .filter((item) => item.status !== "paid" && item.status !== "cancelled")
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0));
  const next = open[0];
  const remaining = open.reduce((sum, item) => sum + item.remainingAmount, 0);
  const firstName = session.user.fullName.trim().split(/\s+/)[0];

  const actions: Array<{ title: string; text: string; href: string; icon: IconName }> = isAdmin
    ? [
        {
          title: dict.nav.adminRules,
          text: dict.adminRules.subtitle,
          href: p("/admin/regles"),
          icon: "scale",
        },
        {
          title: dict.nav.adminAccounts,
          text: dict.adminAccounts.subtitle,
          href: p("/admin/comptes"),
          icon: "users",
        },
        {
          title: dict.nav.adminStats,
          text: dict.adminStats.subtitle,
          href: p("/admin/supervision"),
          icon: "chart",
        },
        {
          title: dict.nav.adminMessages,
          text: dict.adminMessages.subtitle,
          href: p("/admin/messages"),
          icon: "message",
        },
      ]
    : [
        {
          title: dict.dashboard.actions[0].title,
          text: dict.dashboard.actions[0].text,
          href: p("/obligations"),
          icon: "clipboard-check",
        },
        {
          title: dict.dashboard.actions[1].title,
          text: dict.dashboard.actions[1].text,
          href: p("/simulateur"),
          icon: "calculator",
        },
        {
          title: dict.dashboard.actions[2].title,
          text: dict.dashboard.actions[2].text,
          href: p("/operations"),
          icon: "operations",
        },
        {
          title: dict.dashboard.actions[3].title,
          text: dict.dashboard.actions[3].text,
          href: p("/factures/nouvelle"),
          icon: "invoice",
        },
      ];

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <span className="h-px w-6 bg-accent" aria-hidden />
            {dict.nav.mySpace}
          </p>
          <h1 className="mt-2 text-[1.7rem] font-semibold leading-tight text-ink sm:text-[2rem]">
            {dict.dashboard.greeting}, {firstName}
          </h1>
          <p className="mt-1.5 text-sm text-muted">{dict.dashboard.subtitle}</p>
        </div>
        <Badge tone={isAdmin ? "info" : "success"}>
          {isAdmin ? dict.nav.admin : dict.nav.profil}
        </Badge>
      </header>

      {!isAdmin ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat
            label={dict.dashboard.nextDeadline}
            value={next ? formatDate(next.dueDate, locale) : "—"}
            hint={next ? (locale === "fr" ? next.titleFr : next.titleEn) : dict.dashboard.noDeadline}
            icon="calendar"
            tone={next ? "info" : "neutral"}
          />
          <Stat
            label={dict.obligations.remainingAmount}
            value={formatMoney(remaining, locale)}
            hint={`${open.length} ${locale === "fr" ? "échéance(s) ouverte(s)" : "open deadline(s)"}`}
            icon="banknote"
            tone={remaining > 0 ? "warning" : "success"}
          />
          <Stat
            label={dict.nav.profil}
            value={session.merchant?.name ?? "—"}
            hint={session.user.phone}
            icon="building"
          />
        </div>
      ) : null}

      {!isAdmin && !next ? (
        <Card>
          <EmptyState
            icon="calendar"
            title={dict.dashboard.noDeadline}
            description={dict.dashboard.noDeadlineText}
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Link href={p("/profil")} className="btn-primary btn-sm">
                  {dict.dashboard.completeProfile}
                </Link>
                <Link href={p("/obligations")} className="btn-secondary btn-sm">
                  {dict.dashboard.openObligations}
                </Link>
              </div>
            }
          />
        </Card>
      ) : null}

      <section>
        <h2 className="mb-3 text-[15px] font-semibold text-ink">{dict.dashboard.quickActions}</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {actions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="card group flex flex-col p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[var(--shadow-raised)]"
            >
              <span className="grid size-10 place-items-center rounded-lg border border-primary/10 bg-primary-soft text-primary">
                <Icon name={action.icon} className="size-5" />
              </span>
              <h3 className="mt-3 font-semibold text-ink">{action.title}</h3>
              <p className="mt-1 flex-1 text-[13px] leading-relaxed text-muted">{action.text}</p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary">
                {dict.home.open}
                <Icon
                  name="arrow-right"
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
