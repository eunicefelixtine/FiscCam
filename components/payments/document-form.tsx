"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Document } from "@/lib/domain/types";
import type { Locale } from "@/lib/i18n/config";
import { createDocumentAction } from "@/app/actions/arielle";
import { Alert } from "@/components/ui";
import { AttachmentUpload } from "@/components/ui/attachment-upload";

export function DocumentForm({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [filePending, setFilePending] = useState(false);
  const [type, setType] = useState<Document["type"]>("attestation");
  const [name, setName] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileKey, setFileKey] = useState("");
  const [issuedAt, setIssuedAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const fr = locale === "fr";
  const labels = fr
    ? { title: "Type", name: "Nom du document", file: "Fichier", issued: "Date d'émission", expires: "Date d'expiration", save: "Ajouter au coffre-fort", types: ["Attestation", "Patente", "Déclaration", "Quittance", "Autre"], saved: "Document ajouté." }
    : { title: "Type", name: "Document name", file: "File", issued: "Issue date", expires: "Expiry date", save: "Add to the safe", types: ["Certificate", "Licence", "Return", "Receipt", "Other"], saved: "Document added." };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !fileName || !fileKey) {
      setFeedback({ tone: "danger", text: fr ? "Indiquez un nom et choisissez un fichier." : "Enter a name and choose a file." });
      return;
    }
    startTransition(async () => {
      const result = await createDocumentAction({
        type,
        name: name.trim(),
        fileKey,
        fileName,
        issuedAt: issuedAt || undefined,
        expiresAt: expiresAt || undefined,
      });
      if (!result.ok) {
        setFeedback({ tone: "danger", text: result.message });
        return;
      }
      setFeedback({ tone: "success", text: labels.saved });
      setName("");
      setFileName("");
      setFileKey("");
      router.refresh();
    });
  };

  const types: Document["type"][] = ["attestation", "patente", "declaration", "quittance", "other"];

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <div>
        <label className="field-label" htmlFor="document-type">{labels.title}</label>
        <select id="document-type" className="field-input" value={type} onChange={(event) => setType(event.target.value as Document["type"])}>
          {types.map((item, index) => <option key={item} value={item}>{labels.types[index]}</option>)}
        </select>
      </div>
      <div>
        <label className="field-label" htmlFor="document-name">{labels.name}</label>
        <input id="document-name" className="field-input" value={name} onChange={(event) => setName(event.target.value)} required />
      </div>
      <div>
        <AttachmentUpload
          id="document-file"
          label={labels.file}
          locale={locale}
          value={fileKey}
          fileName={fileName}
          onChange={(dataUrl, selectedName) => {
            setFileKey(dataUrl);
            setFileName(selectedName);
          }}
          onBusyChange={setFilePending}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="document-issued">{labels.issued}</label>
          <input id="document-issued" type="date" className="field-input" value={issuedAt} onChange={(event) => setIssuedAt(event.target.value)} />
        </div>
        <div>
          <label className="field-label" htmlFor="document-expires">{labels.expires}</label>
          <input id="document-expires" type="date" className="field-input" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} />
        </div>
      </div>
      <button type="submit" className="btn-primary w-full" disabled={pending || filePending}>{pending ? "…" : labels.save}</button>
      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}
    </form>
  );
}
