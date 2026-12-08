"use client";

import { useEffect } from "react";

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // En production, relayer l'erreur vers Sentry (configuration du lot Clôture).
    console.error("[FiscCam] erreur de page", error);
  }, [error]);

  return (
    <div className="card mx-auto max-w-lg p-8 text-center">
      <p className="badge mx-auto bg-danger-soft text-danger">Erreur</p>
      <h1 className="mt-3 text-xl font-semibold">Une erreur est survenue</h1>
      <p className="mt-2 text-sm text-muted">
        La page n&apos;a pas pu être chargée. Vos saisies locales ne sont pas perdues. / The page
        could not be loaded. Your local entries are not lost.
      </p>
      <button type="button" className="btn-primary mt-5" onClick={reset}>
        Réessayer / Retry
      </button>
    </div>
  );
}
