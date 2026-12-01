export default function Loading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      <div className="h-4 w-32 animate-pulse rounded bg-line" />
      <div className="h-9 w-72 animate-pulse rounded bg-line" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="card h-28 animate-pulse bg-surface" />
        ))}
      </div>
      <div className="card h-72 animate-pulse bg-surface" />
      <p className="sr-only">Chargement… / Loading…</p>
    </div>
  );
}
