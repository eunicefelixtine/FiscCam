"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n/config";
import { ConnectivityBadge } from "./connectivity-badge";
import { LocaleSwitcher } from "./locale-switcher";
import {
  MobileNav,
  MoreMenu,
  NavLink,
  Wordmark,
  type NavGroup,
  type NavItem,
} from "./nav-link";
import { SessionBadge, type SessionSummary } from "./session-badge";
import { NotificationBell } from "@/components/notifications/notification-bell";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function SiteHeader({
  locale,
  dict,
  labels,
  session,
  primary,
  secondary,
  groups,
}: {
  locale: Locale;
  dict: Dictionary;
  labels: { signIn: string; signUp: string; logout: string; menu: string };
  session: SessionSummary | null;
  primary: NavItem[];
  secondary: NavItem[];
  groups: NavGroup[];
}) {
  const pathname = usePathname();
  const minimal =
    pathname.includes("/connexion") || pathname.includes("/inscription");

  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-canvas">
      <div className="mx-auto flex h-[64px] w-full max-w-[1440px] items-center gap-2 px-4 sm:px-6 lg:px-10">
        <Link
          href={`/${locale}`}
          className="rounded-md py-1 focus-visible:outline-2"
          aria-label={`FiscCam — ${locale === "fr" ? "accueil" : "home"}`}
        >
          <Wordmark />
        </Link>

        {!minimal ? (
          <nav
            aria-label={labels.menu}
            className="ml-3 hidden items-center gap-0.5 lg:flex"
          >
            {primary.map((item) => (
              <NavLink key={item.href} {...item} variant="top" />
            ))}
            <MoreMenu
              label={locale === "fr" ? "Plus" : "More"}
              items={secondary}
            />
          </nav>
        ) : null}

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
          {session && !minimal ? (
            <div className="hidden md:block">
              <ConnectivityBadge locale={locale} />
            </div>
          ) : null}

          {session && !minimal ? (
            <div className="hidden sm:block">
              <NotificationBell locale={locale} dict={dict} userId={session.userId} />
            </div>
          ) : null}

          {minimal && !session ? (
            <Link
              href={`/${locale}/${pathname.includes("/connexion") ? "inscription" : "connexion"}`}
              className="btn-primary btn-sm"
            >
              {pathname.includes("/connexion") ? labels.signUp : labels.signIn}
            </Link>
          ) : (
            <SessionBadge
              locale={locale}
              session={session}
              labels={{
                signIn: labels.signIn,
                signUp: labels.signUp,
                logout: labels.logout,
              }}
            />
          )}

          <LocaleSwitcher locale={locale} />

          {!minimal ? (
            <MobileNav
              label={labels.menu}
              closeLabel={locale === "fr" ? "Fermer le menu" : "Close menu"}
              groups={groups}
            />
          ) : null}
        </div>
      </div>
    </header>
  );
}
