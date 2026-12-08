"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { logoutAction } from "@/app/actions/auth";
import type { Locale } from "@/lib/i18n/config";
import type { Role } from "@/lib/domain/types";
import { getRoleLabel } from "@/lib/domain/accounts";

export interface SessionSummary {
  userId: string;
  fullName: string;
  phone: string;
  role: Role;
  merchantName?: string;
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
      <div className="flex items-center gap-1.5">
        <Link
          href={`/${locale}/connexion`}
          className="btn-secondary px-3 py-1.5 text-xs"
        >
          {labels.signIn}
        </Link>
        <Link
          href={`/${locale}/inscription`}
          className="btn-primary hidden px-3 py-1.5 text-xs sm:inline-flex"
        >
          {labels.signUp}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href={session.role === "ADMIN" ? `/${locale}/admin/comptes` : `/${locale}/profil`}
        className="hidden items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs sm:inline-flex"
      >
        <span className="size-2 rounded-full bg-primary" aria-hidden />
        <span className="max-w-[130px] truncate font-semibold text-ink">
          {session.fullName}
        </span>
        <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary-dark">
          {getRoleLabel(locale, session.role)}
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
        className="btn-ghost px-2.5 py-1.5 text-xs text-danger hover:bg-danger-soft"
      >
        {labels.logout}
      </button>
    </div>
  );
}
