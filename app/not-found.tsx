import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="badge bg-primary-soft text-primary">404</p>
      <h1 className="text-2xl font-semibold">Page introuvable / Page not found</h1>
      <p className="text-sm text-muted">
        Cette page n&apos;existe pas ou a été déplacée. This page does not exist or has moved.
      </p>
      <Link className="btn-primary" href="/fr">
        Retour à l&apos;accueil / Back home
      </Link>
    </main>
  );
}
