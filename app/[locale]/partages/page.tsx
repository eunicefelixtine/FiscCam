import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { PageHeader, Card, CardHeader, Disclaimer } from "@/components/ui";
import { ShareLinkPanel } from "@/components/payments/share-link-panel";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: locale === "fr" ? "Partages sécurisés" : "Secure sharing" } : {};
}

export default async function SharingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const fr = locale === "fr";
  return (
    <>
      <PageHeader eyebrow="BF-37" title={fr ? "Partage sécurisé" : "Secure sharing"} subtitle={fr ? "Liens temporaires pour un comptable ou un agent des impôts." : "Temporary links for an accountant or tax agent."} />
      <Disclaimer title={fr ? "Lien limité dans le temps" : "Time-limited link"}>{fr ? "Chaque lien doit être signé, expiré automatiquement et révoqué. Cette démonstration locale prépare le flux sans exposer de données réelles." : "Each link must be signed, automatically expired and revocable. This local demo prepares the flow without exposing real data."}</Disclaimer>
      <Card className="mt-6"><CardHeader title={fr ? "Créer un accès" : "Create access"} /><ShareLinkPanel fr={fr} /></Card>
    </>
  );
}
