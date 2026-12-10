import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { ConnectivityBadge } from "./connectivity-badge";
import { LocaleSwitcher } from "./locale-switcher";
import { NavSection, type NavItem } from "./nav-link";
import { SessionBadge, type SessionSummary } from "./session-badge";
import { NotificationBell } from "@/components/notifications/notification-bell";

function navItems(
  locale: Locale,
  dict: Dictionary,
  session: SessionSummary | null,
) {
  const p = (path: string) => `/${locale}${path}`;

  if (!session) {
    return {
      space: [
        { href: p(""), label: dict.nav.home, exact: true },
        { href: p("/connexion"), label: dict.nav.connexion },
        { href: p("/inscription"), label: dict.nav.inscription },
        { href: p("/fiches"), label: dict.nav.fiches },
      ] as NavItem[],
      activity: [{ href: p("/simulateur"), label: dict.nav.simulateur }] as NavItem[],
      help: [
        { href: p("/aide"), label: dict.nav.aide },
        { href: p("/assistant"), label: dict.nav.assistant },
        { href: p("/annuaire"), label: dict.nav.annuaire },
        { href: p("/notifications"), label: dict.nav.notifications },
      ] as NavItem[],
      admin: [] as NavItem[],
    };
  }

  if (session.role === "ADMIN") {
    return {
      space: [
        { href: p(""), label: dict.nav.home, exact: true },
        { href: p("/fiches"), label: dict.nav.fiches },
      ] as NavItem[],
      activity: [] as NavItem[],
      help: [
        { href: p("/aide"), label: dict.nav.aide },
        { href: p("/assistant"), label: dict.nav.assistant },
        { href: p("/annuaire"), label: dict.nav.annuaire },
        { href: p("/notifications"), label: dict.nav.notifications },
      ] as NavItem[],
      admin: [
        { href: p("/admin/regles"), label: dict.nav.adminRules },
        { href: p("/admin/comptes"), label: dict.nav.adminAccounts },
        { href: p("/admin/messages"), label: dict.nav.adminMessages },
        { href: p("/admin/supervision"), label: dict.nav.adminStats },
      ] as NavItem[],
    };
  }

  return {
    space: [
      { href: p(""), label: dict.nav.home, exact: true },
      { href: p("/profil"), label: dict.nav.profil },
      { href: p("/obligations"), label: dict.nav.obligations },
      { href: p("/calendrier"), label: dict.nav.calendrier },
      { href: p("/fiches"), label: dict.nav.fiches },
    ] as NavItem[],
    activity: [
      { href: p("/simulateur"), label: dict.nav.simulateur },
      { href: p("/declaration"), label: dict.nav.declaration },
      { href: p("/operations"), label: dict.nav.operations },
      { href: p("/factures"), label: dict.nav.factures },
      { href: p("/scan"), label: dict.nav.scan },
    ] as NavItem[],
    help: [
      { href: p("/aide"), label: dict.nav.aide },
      { href: p("/assistant"), label: dict.nav.assistant },
      { href: p("/annuaire"), label: dict.nav.annuaire },
      { href: p("/notifications"), label: dict.nav.notifications },
    ] as NavItem[],
    admin: [] as NavItem[],
  };
}

export function AppShell({
  locale,
  dict,
  session = null,
  children,
}: {
  locale: Locale;
  dict: Dictionary;
  session?: SessionSummary | null;
  children: ReactNode;
}) {
  const { space, activity, help, admin } = navItems(locale, dict, session);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        {locale === "fr" ? "Aller au contenu" : "Skip to content"}
      </a>

      <aside className="no-print hidden border-r border-line bg-surface lg:flex lg:flex-col">
        <div className="border-b border-line px-5 py-5">
          <Link href={`/${locale}`} className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-sm font-bold text-white">
              Fc
            </span>
            <span>
              <span className="block text-sm font-bold tracking-tight">FiscCam</span>
              <span className="block text-xs text-muted">{dict.meta.tagline}</span>
            </span>
          </Link>
        </div>
        <nav aria-label={dict.nav.menu} className="flex-1 space-y-3 overflow-y-auto px-3 py-4">
          <NavSection title={dict.nav.mySpace} items={space} />
          <NavSection title={dict.nav.myActivity} items={activity} />
          <NavSection title={dict.nav.help} items={help} />
          <NavSection title={dict.nav.admin} items={admin} />
        </nav>
        <div className="border-t border-line p-4">
          <p className="text-[11px] leading-relaxed text-muted">{dict.footer.lot}</p>
          <p className="mt-1 text-[11px] text-muted">{dict.footer.demo}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-canvas/85 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <Link href={`/${locale}`} className="flex items-center gap-2 lg:hidden">
              <span className="grid size-8 place-items-center rounded-lg bg-primary text-xs font-bold text-white">
                Fc
              </span>
              <span className="text-sm font-bold">FiscCam</span>
            </Link>
            <details className="relative lg:hidden">
              <summary className="btn-secondary cursor-pointer list-none px-3 py-2 text-xs">
                {dict.nav.menu}
              </summary>
              <div className="absolute left-0 top-11 z-30 max-h-[75vh] w-64 overflow-y-auto rounded-2xl border border-line bg-surface p-3 shadow-xl">
                <NavSection title={dict.nav.mySpace} items={space} />
                <NavSection title={dict.nav.myActivity} items={activity} />
                <NavSection title={dict.nav.help} items={help} />
                <NavSection title={dict.nav.admin} items={admin} />
              </div>
            </details>
            <span className="hidden text-xs font-medium text-muted xl:inline">
              {dict.footer.lot}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <SessionBadge
              locale={locale}
              session={session}
              labels={{
                signIn: dict.auth.signIn,
                signUp: dict.auth.signUp,
                logout: dict.auth.logout,
              }}
            />
            <ConnectivityBadge locale={locale} />
            <LocaleSwitcher locale={locale} />
            {session && <NotificationBell locale={locale} dict={dict} userId={session.userId} />}
          </div>
        </header>

        <main id="contenu" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>

        <footer className="no-print border-t border-line px-4 py-5 text-xs text-muted sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <span>{dict.footer.safety}</span>
            <span>{dict.footer.demo}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
