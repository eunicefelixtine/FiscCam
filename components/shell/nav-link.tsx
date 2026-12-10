"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/ui/icon";

export interface NavItem {
  href: string;
  label: string;
  exact?: boolean;
  icon?: IconName;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

/** Mot-symbole : uniquement du texte, mis en forme par CSS. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`wordmark ${className}`}>
      Fisc<span className="wordmark-accent">Cam</span>
    </span>
  );
}

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

export function NavLink({
  href,
  label,
  exact = false,
  icon,
  variant = "sidebar",
  onNavigate,
}: NavItem & {
  variant?: "sidebar" | "top";
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = isActive(pathname, href, exact);

  if (variant === "top") {
    return (
      <Link
        href={href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={`relative rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors ${
          active
            ? "text-primary-dark after:absolute after:inset-x-3 after:-bottom-[1px] after:h-0.5 after:rounded-full after:bg-primary"
            : "text-ink-soft hover:bg-primary-soft/60 hover:text-ink"
        }`}
      >
        {label}
      </Link>
    );
  }

  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`group flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors ${
        active
          ? "bg-primary-soft text-primary-dark"
          : "text-ink-soft hover:bg-canvas hover:text-ink"
      }`}
    >
      {icon ? (
        <Icon
          name={icon}
          className={`size-[18px] shrink-0 ${
            active ? "text-primary" : "text-muted group-hover:text-ink-soft"
          }`}
        />
      ) : null}
      <span className="truncate">{label}</span>
    </Link>
  );
}

export function NavSection({
  title,
  items,
  onNavigate,
}: {
  title: string;
  items: NavItem[];
  onNavigate?: () => void;
}) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-0.5">
      <p className="px-3 pb-1 pt-4 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted/90">
        {title}
      </p>
      {items.map((item) => (
        <NavLink key={item.href} {...item} onNavigate={onNavigate} />
      ))}
    </div>
  );
}

/** Menu déroulant « Plus » pour les liens secondaires (desktop). */
export function MoreMenu({
  label,
  items,
}: {
  label: string;
  items: NavItem[];
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (items.length === 0) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        className="flex items-center gap-1 rounded-md px-3 py-2 text-[13.5px] font-medium text-ink-soft transition-colors hover:bg-primary-soft/60 hover:text-ink"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        <Icon
          name="chevron-down"
          className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-40 mt-1 w-56 overflow-hidden rounded-xl border border-line bg-surface py-1.5 shadow-[var(--shadow-raised)]">
          {items.map((item) => (
            <NavLink key={item.href} {...item} onNavigate={() => setOpen(false)} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function MobileNav({
  label,
  closeLabel,
  groups,
}: {
  label: string;
  closeLabel: string;
  groups: NavGroup[];
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        className="icon-btn border-line bg-surface"
        aria-expanded={open}
        aria-controls="mobile-navigation"
        aria-label={open ? closeLabel : label}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name={open ? "close" : "menu"} className="size-5" />
      </button>

      {open ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
            aria-label={closeLabel}
            tabIndex={-1}
            onClick={() => setOpen(false)}
          />
          <div
            id="mobile-navigation"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            className="absolute inset-y-0 right-0 flex w-[86%] max-w-[320px] flex-col border-l border-line bg-surface shadow-2xl outline-none"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-4">
              <Wordmark className="text-[17px]" />
              <button
                type="button"
                className="icon-btn"
                aria-label={closeLabel}
                onClick={() => setOpen(false)}
              >
                <Icon name="close" className="size-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-2.5 pb-6">
              {groups.map((group) => (
                <NavSection
                  key={group.title}
                  title={group.title}
                  items={group.items}
                  onNavigate={() => setOpen(false)}
                />
              ))}
            </nav>
          </div>
        </div>
      ) : null}
    </div>
  );
}
