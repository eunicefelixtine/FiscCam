"use client";

import { useState } from "react";
import { createShareLink } from "@/lib/domain/arielle-reports";
import type { ShareLink } from "@/lib/domain/arielle-reports";

export function ShareLinkPanel({ fr }: { fr: boolean }) {
  const [scope, setScope] = useState<"payments" | "documents">("payments");
  const [hours, setHours] = useState(24);
  const [link, setLink] = useState<ShareLink | null>(null);

  const revoke = () => {
    if (link) setLink({ ...link, revoked: true });
  };

  return <div className="card-pad grid gap-4 sm:grid-cols-2">
    <div><label className="field-label">{fr ? "Périmètre" : "Scope"}</label><select className="field-input" value={scope} onChange={(event) => setScope(event.target.value as typeof scope)}><option value="payments">{fr ? "Paiements" : "Payments"}</option><option value="documents">{fr ? "Documents" : "Documents"}</option></select></div>
    <div><label className="field-label">{fr ? "Durée" : "Duration"}</label><select className="field-input" value={hours} onChange={(event) => setHours(Number(event.target.value))}><option value="24">24 heures</option><option value="72">72 heures</option><option value="168">7 jours</option></select></div>
    <button type="button" className="btn-primary sm:col-span-2" onClick={() => setLink(createShareLink(scope, hours))}>{fr ? "Créer le lien limité" : "Create limited link"}</button>
    {link ? <div className="sm:col-span-2 rounded-2xl border border-line p-4 text-sm"><p className="break-all font-mono text-xs">{`${typeof window === "undefined" ? "" : window.location.origin}/shared/${link.token}`}</p><p className="mt-2 text-xs text-muted">{fr ? "Expire le" : "Expires"} {new Date(link.expiresAt).toLocaleString()} · {link.revoked ? (fr ? "Révoqué" : "Revoked") : (fr ? "Actif" : "Active")}</p>{!link.revoked ? <button type="button" className="btn-secondary mt-3 text-danger" onClick={revoke}>{fr ? "Révoquer" : "Revoke"}</button> : null}</div> : null}
  </div>;
}
