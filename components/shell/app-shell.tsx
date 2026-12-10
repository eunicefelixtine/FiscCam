import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { SiteHeader } from "./site-header";
import type { NavGroup, NavItem } from "./nav-link";
import type { SessionSummary } from "./session-badge";

/**
 * Navigation simplifiée : une seule barre supérieure, dont le contenu dépend
 * du statut de connexion et du rôle. Les pages d'authentification utilisent une
 * barre minimale pour ne pas distraire du formulaire.
 */
function navigation(
  locale: Locale,
  dict: Dictionary,
  session: SessionSummary | null,
) {
  const p = (path: string) => `/${locale}${path}`;

  if (!session) {
    return {
      primary: [
        { href: p(""), label: dict.nav.home, exact: true },
        { href: p("/simulateur"), label: dict.nav.simulateur },
        { href: p("/fiches"), label: dict.nav.fiches },
        { href: p("/aide"), label: dict.nav.aide },
      ] as NavItem[],
      secondary: [
        { href: p("/assistant"), label: dict.nav.assistant },
        { href: p("/annuaire"), label: dict.nav.annuaire },
      ] as NavItem[],
      groups: [
        {
          title: locale === "fr" ? "Découvrir" : "Discover",
          items: [
            { href: p(""), label: dict.nav.home, exact: true, icon: "home" },
            { href: p("/simulateur"), label: dict.nav.simulateur, icon: "calculator" },
            { href: p("/fiches"), label: dict.nav.fiches, icon: "book" },
          ],
        },
        {
          title: dict.nav.help,
          items: [
            { href: p("/aide"), label: dict.nav.aide, icon: "help" },
            { href: p("/assistant"), label: dict.nav.assistant, icon: "assistant" },
            { href: p("/annuaire"), label: dict.nav.annuaire, icon: "map-pin" },
          ],
        },
        {
          title: locale === "fr" ? "Mon compte" : "My account",
          items: [
            { href: p("/connexion"), label: dict.nav.connexion, icon: "logout" },
            { href: p("/inscription"), label: dict.nav.inscription, icon: "user" },
          ],
        },
      ] as NavGroup[],
    };
  }

  if (session.role === "ADMIN") {
    return {
      primary: [
        { href: p(""), label: dict.nav.home, exact: true },
        { href: p("/admin/regles"), label: dict.nav.adminRules },
        { href: p("/admin/comptes"), label: dict.nav.adminAccounts },
        { href: p("/admin/messages"), label: dict.nav.adminMessages },
        { href: p("/admin/supervision"), label: dict.nav.adminStats },
      ] as NavItem[],
      secondary: [
        { href: p("/fiches"), label: dict.nav.fiches },
        { href: p("/aide"), label: dict.nav.aide },
        { href: p("/notifications"), label: dict.nav.notifications },
        { href: p("/annuaire"), label: dict.nav.annuaire },
      ] as NavItem[],
      groups: [
        {
          title: dict.nav.admin,
          items: [
            { href: p(""), label: dict.nav.home, exact: true, icon: "home" },
            { href: p("/admin/regles"), label: dict.nav.adminRules, icon: "scale" },
            { href: p("/admin/comptes"), label: dict.nav.adminAccounts, icon: "users" },
            { href: p("/admin/messages"), label: dict.nav.adminMessages, icon: "message" },
            { href: p("/admin/supervision"), label: dict.nav.adminStats, icon: "chart" },
          ],
        },
        {
          title: dict.nav.help,
          items: [
            { href: p("/fiches"), label: dict.nav.fiches, icon: "book" },
            { href: p("/aide"), label: dict.nav.aide, icon: "help" },
            { href: p("/notifications"), label: dict.nav.notifications, icon: "message" },
            { href: p("/annuaire"), label: dict.nav.annuaire, icon: "map-pin" },
          ],
        },
      ] as NavGroup[],
    };
  }

  return {
    primary: [
      { href: p(""), label: dict.nav.home, exact: true },
      { href: p("/obligations"), label: dict.nav.obligations },
      { href: p("/operations"), label: dict.nav.operations },
      { href: p("/factures"), label: dict.nav.factures },
    ] as NavItem[],
    secondary: [
      { href: p("/profil"), label: dict.nav.profil },
      { href: p("/calendrier"), label: dict.nav.calendrier },
      { href: p("/declaration"), label: dict.nav.declaration },
      { href: p("/scan"), label: dict.nav.scan },
      { href: p("/simulateur"), label: dict.nav.simulateur },
      { href: p("/fiches"), label: dict.nav.fiches },
      { href: p("/notifications"), label: dict.nav.notifications },
      { href: p("/aide"), label: dict.nav.aide },
    ] as NavItem[],
    groups: [
      {
        title: dict.nav.mySpace,
        items: [
          { href: p(""), label: dict.nav.home, exact: true, icon: "home" },
          { href: p("/obligations"), label: dict.nav.obligations, icon: "clipboard-check" },
          { href: p("/calendrier"), label: dict.nav.calendrier, icon: "calendar" },
          { href: p("/notifications"), label: dict.nav.notifications, icon: "message" },
          { href: p("/profil"), label: dict.nav.profil, icon: "user" },
        ],
      },
      {
        title: dict.nav.myActivity,
        items: [
          { href: p("/operations"), label: dict.nav.operations, icon: "operations" },
          { href: p("/factures"), label: dict.nav.factures, icon: "invoice" },
          { href: p("/declaration"), label: dict.nav.declaration, icon: "file-text" },
          { href: p("/scan"), label: dict.nav.scan, icon: "scan" },
        ],
      },
      {
        title: dict.nav.help,
        items: [
          { href: p("/simulateur"), label: dict.nav.simulateur, icon: "calculator" },
          { href: p("/fiches"), label: dict.nav.fiches, icon: "book" },
          { href: p("/aide"), label: dict.nav.aide, icon: "help" },
        ],
      },
    ] as NavGroup[],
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
  const { primary, secondary, groups } = navigation(locale, dict, session);
  const p = (path: string) => `/${locale}${path}`;
  const year = new Date().getFullYear();

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {locale === "fr" ? "Aller au contenu" : "Skip to content"}
      </a>

      <SiteHeader
        locale={locale}
        dict={dict}
        labels={{
          signIn: dict.auth.signIn,
          signUp: dict.auth.signUp,
          logout: dict.auth.logout,
          menu: dict.nav.menu,
        }}
        session={session}
        primary={primary}
        secondary={secondary}
        groups={groups}
      />

      <main
        id="contenu"
        className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 sm:py-7 lg:px-10"
      >
        {children}
      </main>

      <footer className="no-print bg-primary-dark text-white/75">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-3 px-4 py-6 text-xs sm:flex-row sm:px-6 lg:px-10">
          <p className="text-white/70">
            © {year} FiscCam
            <span className="hidden sm:inline"> · {dict.meta.tagline}</span>
          </p>
          <nav aria-label={dict.nav.help} className="flex items-center gap-5">
            {!session ? (
              <Link href={p("/simulateur")} className="transition-colors hover:text-white">
                {dict.nav.simulateur}
              </Link>
            ) : null}
            <Link href={p("/aide")} className="transition-colors hover:text-white">
              {dict.nav.aide}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
