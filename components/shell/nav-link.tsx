"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavItem {
  href: string;
  label: string;
  exact?: boolean;
}

export function NavLink({
  href,
  label,
  exact = false,
  onNavigate,
}: NavItem & { onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = exact
    ? pathname === href
    : pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
        active ? "bg-primary-soft text-primary-dark" : "text-ink-soft hover:bg-canvas"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${active ? "bg-primary" : "bg-line"}`}
        aria-hidden
      />
      {label}
    </Link>
  );
}

export function NavSection({
  title,
  items,
}: {
  title: string;
  items: NavItem[];
}) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="px-3 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        {title}
      </p>
      {items.map((item) => (
        <NavLink key={item.href} {...item} />
      ))}
    </div>
  );
}
