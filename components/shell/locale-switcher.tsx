"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, type Locale } from "@/lib/i18n/config";
import { Icon } from "@/components/ui/icon";

export function LocaleSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname() ?? `/${locale}`;
  const rest = pathname.replace(new RegExp(`^/(${locales.join("|")})(?=/|$)`), "");
  return (
    <div
      className="flex items-center gap-0.5 rounded-full border border-line bg-surface p-1"
      role="group"
      aria-label={locale === "fr" ? "Changer de langue" : "Change language"}
    >
      <Icon name="globe" className="ml-1 size-3.5 text-muted" />
      {locales.map((code) => (
        <Link
          key={code}
          href={`/${code}${rest || ""}`}
          aria-current={code === locale ? "true" : undefined}
          className={`rounded-full px-2 py-[3px] text-[11px] font-semibold uppercase tracking-wide transition-colors ${
            code === locale
              ? "bg-primary text-white"
              : "text-muted hover:bg-canvas hover:text-ink"
          }`}
        >
          {code}
        </Link>
      ))}
    </div>
  );
}
