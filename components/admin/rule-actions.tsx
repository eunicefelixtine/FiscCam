"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { RuleStatus } from "@/lib/domain/types";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { archiveRuleAction, publishRuleAction } from "@/app/actions/admin-rules";
import { Alert } from "@/components/ui";

export function RuleActions({
  locale,
  dict,
  id,
  status,
}: {
  locale: Locale;
  dict: Dictionary;
  id: string;
  status: RuleStatus;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const publish = () => {
    if (!window.confirm(dict.adminRules.publishWarn)) return;
    startTransition(async () => {
      const result = await publishRuleAction(id);
      if (!result.ok) {
        setMessage({ tone: "danger", text: result.message });
        return;
      }
      setMessage({ tone: "success", text: dict.adminRules.published });
      router.refresh();
    });
  };

  const archive = () => {
    if (!window.confirm(dict.adminRules.archiveWarn)) return;
    startTransition(async () => {
      const result = await archiveRuleAction(id);
      if (!result.ok) {
        setMessage({ tone: "danger", text: result.message });
        return;
      }
      setMessage({ tone: "success", text: dict.adminRules.archived });
      router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status === "draft" ? (
          <button type="button" className="btn-primary" onClick={publish} disabled={pending}>
            {dict.adminRules.publish}
          </button>
        ) : null}
        {status !== "archived" ? (
          <>
            <Link href={`/${locale}/admin/regles/nouvelle?base=${id}`} className="btn-secondary">
              {dict.adminRules.newVersion}
            </Link>
            <button type="button" className="btn-danger" onClick={archive} disabled={pending}>
              {dict.adminRules.archive}
            </button>
          </>
        ) : (
          <Link href={`/${locale}/admin/regles/nouvelle?base=${id}`} className="btn-secondary">
            {dict.adminRules.newVersion}
          </Link>
        )}
      </div>
      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}
    </div>
  );
}
