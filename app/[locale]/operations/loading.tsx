export default function Loading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      <div className="h-4 w-32 animate-pulse rounded bg-line" />
      <div className="h-9 w-72 animate-pulse rounded bg-line" />
      <div className="grid gap-5 md:grid-cols-2">
        <div className="card h-80 animate-pulse bg-surface" />
        <div className="card h-80 animate-pulse bg-surface" />
      </div>
      <div className="card h-56 animate-pulse bg-surface" />
      <p className="sr-only">Chargement… / Loading…</p>
    </div>
  );
}
