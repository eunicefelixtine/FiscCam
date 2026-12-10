import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { requirePageSession } from "@/lib/auth/session";
import { listPayments } from "@/lib/store/repository";
import { reconcileMobileMoney } from "@/lib/domain/arielle-reports";
import { formatMoney, formatDate } from "@/lib/domain/money";
import { PageHeader, Card, CardHeader, Badge, EmptyState, Alert } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: locale === "fr" ? "Rapprochement" : "Reconciliation" }
    : {};
}

export default async function ReconciliationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePageSession(locale, `/${locale}/rapprochement`);
  const payments = await listPayments();
  const result = reconcileMobileMoney([], payments);
  const fr = locale === "fr";

  return (
    <>
      <PageHeader
        eyebrow={fr ? "Paiements" : "Payments"}
        title={fr ? "Rapprochement Mobile Money" : "Mobile Money reconciliation"}
        subtitle={
          fr
            ? "Comparez un relevé de paiements à vos enregistrements. Chaque proposition doit être validée par une personne."
            : "Compare a payment statement with your records. Every proposal must be reviewed by a person."
        }
      />

      <div className="space-y-5">
        <Alert tone="info" title={fr ? "Import de relevé non disponible" : "Statement import not available"}>
          {fr
            ? "Cette version ne reçoit pas encore de relevés Mobile Money réels. Aucune donnée fictive n'est affichée : vos paiements enregistrés restent consultables ci-dessous."
            : "This version does not yet receive real Mobile Money statements. No fictional data is shown: your recorded payments remain available below."}
        </Alert>

        <Card>
          <CardHeader
            title={fr ? "Résultat du rapprochement" : "Reconciliation result"}
            subtitle={`${result.matchedCount} ${fr ? "correspondance(s)" : "match(es)"}`}
          />
          <EmptyState
            icon="refresh"
            title={fr ? "Aucun relevé à rapprocher" : "No statement to reconcile"}
            description={
              fr
                ? "Dès qu'un relevé sera importé, les correspondances proposées apparaîtront ici avec leur statut."
                : "As soon as a statement is imported, suggested matches will appear here with their status."
            }
          />
        </Card>

        <Card>
          <CardHeader
            title={fr ? "Paiements enregistrés" : "Recorded payments"}
            subtitle={`${payments.length} ${fr ? "paiement(s)" : "payment(s)"}`}
          />
          {payments.length === 0 ? (
            <EmptyState
              icon="banknote"
              title={fr ? "Aucun paiement enregistré" : "No payment recorded"}
              description={
                fr
                  ? "Enregistrez un paiement depuis une obligation pour le voir apparaître ici."
                  : "Record a payment from an obligation to see it here."
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {payments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6"
                >
                  <div>
                    <p className="font-semibold text-ink">{payment.reference}</p>
                    <p className="text-xs text-muted">
                      {formatDate(`${payment.date}T12:00:00Z`, locale)} ·{" "}
                      {formatMoney(payment.amount, locale)}
                    </p>
                  </div>
                  <Badge tone={payment.status === "recorded" ? "success" : "warning"}>
                    {payment.status === "recorded"
                      ? fr
                        ? "Enregistré"
                        : "Recorded"
                      : fr
                        ? "En attente"
                        : "Pending"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
