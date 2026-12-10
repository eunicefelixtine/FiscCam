"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { logoutAction } from "@/app/actions/auth";
import type { Locale } from "@/lib/i18n/config";
import type { Role } from "@/lib/domain/types";
import { getRoleLabel } from "@/lib/domain/accounts";
import { Icon } from "@/components/ui/icon";

export interface SessionSummary {
  userId: string;
  fullName: string;
  phone: string;
  role: Role;
  merchantName?: string;
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function SessionBadge({
  locale,
  session,
  labels,
}: {
  locale: Locale;
  session: SessionSummary | null;
  labels: {
    signIn: string;
    signUp: string;
    logout: string;
  };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (!session) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href={`/${locale}/connexion`}
          className="btn-secondary btn-sm gap-1.5 sm:gap-2"
        >
          <Icon name="user" className="hidden size-4 sm:block" />
          {labels.signIn}
        </Link>
        <Link
          href={`/${locale}/inscription`}
          className="btn-primary btn-sm hidden sm:inline-flex"
        >
          {labels.signUp}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <Link
        href={session.role === "ADMIN" ? `/${locale}/admin/comptes` : `/${locale}/profil`}
        className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 transition-colors hover:border-primary/35 hover:bg-primary-soft/40"
      >
        <span className="grid size-7 place-items-center rounded-full bg-primary text-[11px] font-bold text-white">
          {initials(session.fullName) || "F"}
        </span>
        <span className="hidden max-w-[130px] flex-col leading-tight sm:flex">
          <span className="truncate text-[12px] font-semibold text-ink">
            {session.fullName}
          </span>
          <span className="text-[10.5px] text-muted">
            {getRoleLabel(locale, session.role)}
          </span>
        </span>
      </Link>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          startTransition(async () => {
            await logoutAction();
            router.refresh();
          });
        }}
        className="icon-btn hover:bg-danger-soft hover:text-danger"
        title={labels.logout}
        aria-label={labels.logout}
      >
        <Icon name="logout" className="size-[18px]" />
      </button>
    </div>
  );
}
