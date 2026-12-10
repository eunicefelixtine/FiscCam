import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { requirePageSession } from "@/lib/auth/session";
import { listDocuments } from "@/lib/store/repository";
import { isDocumentExpiringSoon } from "@/lib/domain/payments";
import { formatDate } from "@/lib/domain/money";
import { Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { DocumentForm } from "@/components/payments/document-form";
import { PrintButton } from "@/components/payments/print-button";
import { Illustration } from "@/components/illustrations";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: locale === "fr" ? "Coffre-fort documentaire" : "Document safe" } : {};
}

export default async function DocumentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePageSession(locale, `/${locale}/documents`);
  const documents = await listDocuments();
  const fr = locale === "fr";
  const expiring = documents.filter((document) => isDocumentExpiringSoon(document.expiresAt));

  const typeLabels: Record<string, [string, string]> = {
    attestation: ["Attestation", "Certificate"], patente: ["Patente", "Licence"], declaration: ["Déclaration", "Return"], quittance: ["Quittance", "Receipt"], other: ["Autre", "Other"],
  };

  return (
    <>
      <div className="mx-auto max-w-md mb-8">
        <Illustration illustration="documents" />
      </div>
      <PageHeader eyebrow={fr ? "Documents" : "Documents"} title={fr ? "Coffre-fort documentaire" : "Document safe"} subtitle={fr ? "Attestations, patentes, déclarations et quittances." : "Certificates, licences, returns and receipts."} />
      {expiring.length > 0 ? <div className="mb-6 rounded-2xl border border-warning bg-warning-soft p-4 text-sm"><strong>{fr ? "Rappel à 30 jours" : "30-day reminder"}</strong><p className="mt-1 text-muted">{expiring.map((document) => document.name).join(" · ")}</p></div> : null}
      <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
        <Card><CardHeader title={fr ? "Ajouter un document" : "Add a document"} /><div className="card-pad"><DocumentForm locale={locale} /></div></Card>
        <Card>
          <CardHeader title={fr ? "Mes documents" : "My documents"} subtitle={`${documents.length} ${fr ? "document(s)" : "document(s)"}`} />
          {documents.length === 0 ? <div className="card-pad"><EmptyState title={fr ? "Aucun document" : "No documents"} description={fr ? "Ajoutez votre premier justificatif." : "Add your first supporting document."} /></div> : (
            <div className="card-pad grid gap-3">
              {documents.map((document) => (
                <article key={document.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-line p-4">
                  {/^data:image\/(?:jpeg|png|webp);base64,/.test(document.fileKey) ? (
                    <img
                      src={document.fileKey}
                      alt={document.name}
                      className="size-16 rounded-xl border border-line object-cover"
                    />
                  ) : null}
                  <div>
                    <div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{document.name}</p><Badge tone="neutral">{typeLabels[document.type]?.[fr ? 0 : 1]}</Badge>{document.expiresAt && isDocumentExpiringSoon(document.expiresAt) ? <Badge tone="warning">{fr ? "Expire bientôt" : "Expiring soon"}</Badge> : null}</div>
                    <p className="mt-2 text-xs text-muted">{document.fileName}{document.expiresAt ? ` · ${fr ? "Expire le" : "Expires"} ${formatDate(`${document.expiresAt}T12:00:00Z`, locale)}` : ""}</p>
                  </div>
                  {document.fileKey.startsWith("data:") ? <a className="btn-secondary text-xs" href={document.fileKey} download={document.fileName}>{fr ? "Télécharger" : "Download"}</a> : <Badge tone="neutral">PDF / fichier local</Badge>}
                </article>
              ))}
            </div>
          )}
        </Card>
      </div>
      <div className="card-pad border-t border-line"><PrintButton label={fr ? "Exporter la fiche en PDF" : "Export record to PDF"} /></div>
    </>
  );
}
