"use client";

import { useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/config";

const MAX_FILE_BYTES = 2.5 * 1024 * 1024;
const MAX_SOURCE_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_IMAGE_SIDE = 1920;

type PreparedFile = { dataUrl: string; fileName: string; size: number };
type PreparationError = "unsupported" | "tooLarge" | "unreadable";

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("File could not be read"));
    };
    reader.onerror = () => reject(new Error("File could not be read"));
    reader.readAsDataURL(blob);
  });
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image could not be decoded"));
    };
    image.src = url;
  });
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Image could not be compressed"))),
      type,
      quality,
    );
  });
}

async function prepareFile(file: File): Promise<PreparedFile> {
  if (file.type === "application/pdf") {
    if (file.size > MAX_FILE_BYTES) throw new Error("tooLarge");
    return { dataUrl: await readAsDataUrl(file), fileName: file.name, size: file.size };
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("unsupported");
  }
  if (file.size > MAX_SOURCE_IMAGE_BYTES) throw new Error("tooLarge");

  try {
    const image = await loadImage(file);
    if (image.naturalWidth * image.naturalHeight > 40_000_000) throw new Error("tooLarge");

    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("unreadable");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    let blob = await canvasBlob(canvas, "image/webp", 0.82);
    if (blob.size > MAX_FILE_BYTES) blob = await canvasBlob(canvas, "image/webp", 0.68);
    if (blob.size > MAX_FILE_BYTES) throw new Error("tooLarge");

    const extension = blob.type === "image/webp" ? "webp" : "png";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    return {
      dataUrl: await readAsDataUrl(blob),
      fileName: `${baseName}.${extension}`,
      size: blob.size,
    };
  } catch (error) {
    if (error instanceof Error && error.message === "tooLarge") throw error;
    throw new Error("unreadable");
  }
}

function formatSize(bytes: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
  }).format(bytes / 1024) + " KB";
}

export function AttachmentUpload({
  id,
  label,
  locale,
  value = "",
  fileName = "",
  onChange,
  onBusyChange,
}: {
  id: string;
  label: string;
  locale: Locale;
  value?: string;
  fileName?: string;
  onChange: (dataUrl: string, fileName: string) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<PreparedFile | null>(() =>
    value && fileName ? { dataUrl: value, fileName, size: 0 } : null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PreparationError | null>(null);
  const fr = locale === "fr";

  const chooseFile = async (file?: File) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    onBusyChange?.(true);
    try {
      const prepared = await prepareFile(file);
      setSelected(prepared);
      onChange(prepared.dataUrl, prepared.fileName);
    } catch (reason) {
      setError(
        reason instanceof Error &&
          (reason.message === "tooLarge" || reason.message === "unsupported")
          ? reason.message
          : "unreadable",
      );
    } finally {
      setBusy(false);
      onBusyChange?.(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const clearFile = () => {
    setSelected(null);
    setError(null);
    onChange("", "");
  };

  const isImage = Boolean(selected?.dataUrl.match(/^data:image\/(?:jpeg|png|webp);base64,/));
  const isPdf = selected?.dataUrl.startsWith("data:application/pdf;base64,");

  return (
    <div>
      <label className="field-label" htmlFor={id}>{label}</label>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="sr-only"
        disabled={busy}
        onChange={(event) => void chooseFile(event.target.files?.[0])}
      />
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-line bg-canvas p-3">
        {isImage ? (
          <img
            src={selected?.dataUrl}
            alt={fr ? `Aperçu de ${selected?.fileName}` : `Preview of ${selected?.fileName}`}
            className="size-16 rounded-lg border border-line bg-white object-cover"
          />
        ) : (
          <div
            className="grid size-16 shrink-0 place-items-center rounded-lg border border-line bg-white text-xs font-bold text-primary"
            aria-hidden="true"
          >
            {isPdf ? "PDF" : "FICHIER"}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">
            {selected?.fileName ?? (fr ? "Aucun fichier sélectionné" : "No file selected")}
          </p>
          <p className="mt-1 text-xs text-muted">
            {busy
              ? fr ? "Préparation du fichier…" : "Preparing file…"
              : selected?.size
                ? formatSize(selected.size, locale)
                : fr ? "Images optimisées sur cet appareil · PDF accepté" : "Images optimized on this device · PDF accepted"}
          </p>
        </div>
        <label
          htmlFor={id}
          className={`btn-secondary cursor-pointer text-xs ${busy ? "pointer-events-none opacity-60" : ""}`}
        >
          {selected ? fr ? "Remplacer" : "Replace" : fr ? "Choisir un fichier" : "Choose file"}
        </label>
        {selected ? (
          <button type="button" className="btn-ghost text-xs" onClick={clearFile} disabled={busy}>
            {fr ? "Retirer" : "Remove"}
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="mt-2 text-sm text-danger" role="alert">
          {error === "unsupported"
            ? fr ? "Format non pris en charge. Choisissez une image JPG, PNG, WebP ou un PDF." : "Unsupported format. Choose a JPG, PNG, WebP image or PDF."
            : error === "tooLarge"
              ? fr ? "Fichier trop volumineux. Limite : 2,5 Mo après optimisation." : "File is too large. Limit: 2.5 MB after optimization."
              : fr ? "Impossible de lire ce fichier. Essayez un autre fichier." : "Could not read this file. Try another one."}
        </p>
      ) : null}
    </div>
  );
}
