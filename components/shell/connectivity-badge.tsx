"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import { Icon } from "@/components/ui/icon";

/**
 * Indicateur de connectivité + synchronisation du langage du document.
 * Le mode hors ligne est une exigence transversale : l'utilisateur doit
 * toujours savoir s'il travaille en local (file d'attente) ou en ligne.
 */
export function ConnectivityBadge({ locale }: { locale: Locale }) {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    document.documentElement.lang = locale;
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [locale]);

  const label = online
    ? locale === "fr"
      ? "En ligne"
      : "Online"
    : locale === "fr"
      ? "Hors ligne"
      : "Offline";

  return (
    <span
      className={`badge border ${
        online
          ? "border-primary/15 bg-primary-soft/70 text-primary-dark"
          : "border-accent/30 bg-accent-soft text-accent-ink"
      }`}
      title={
        online
          ? "Connexion active"
          : "Mode hors ligne : les saisies sont conservées localement"
      }
    >
      <Icon name={online ? "wifi" : "wifi-off"} className="size-3.5" />
      {label}
    </span>
  );
}
