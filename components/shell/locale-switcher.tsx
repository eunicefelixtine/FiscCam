"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, type Locale } from "@/lib/i18n/config";

export function LocaleSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname() ?? `/${locale}`;
  const rest = pathname.replace(new RegExp(`^/(${locales.join("|")})(?=/|$)`), "");
  return (
    <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-1 text-xs font-semibold">
      {locales.map((code) => (
        <Link
          key={code}
          href={`/${code}${rest || ""}`}
          aria-current={code === locale ? "true" : undefined}
          className={`rounded-full px-2.5 py-1 uppercase ${
            code === locale ? "bg-primary text-white" : "text-ink-soft hover:bg-canvas"
          }`}
        >
          {code}
        </Link>
      ))}
    </div>
  );
}
