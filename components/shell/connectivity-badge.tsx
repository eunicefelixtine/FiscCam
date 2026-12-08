"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/config";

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

  return (
    <span
      className={`badge ${online ? "bg-primary-soft text-primary-dark" : "bg-accent-soft text-[#6b4f00]"}`}
      title={online ? "Connexion active" : "Mode hors ligne : les saisies sont conservées localement"}
    >
      <span className={`size-1.5 rounded-full ${online ? "bg-primary" : "bg-accent"}`} aria-hidden />
      {online ? (locale === "fr" ? "En ligne" : "Online") : locale === "fr" ? "Hors ligne" : "Offline"}
    </span>
  );
}
