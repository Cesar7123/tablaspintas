"use client";

import { FileText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileDropzone } from "./FileDropzone";
import { PdfPreview } from "./PdfPreview";

type PdfUploadProps = {
  label: string;
  file: File | null;
  previewFile?: File | null;
  currentUrl: string;
  hasStoredFile?: boolean;
  onFileChange: (file: File) => void;
  onRemove: () => void;
  disabled?: boolean;
  showPreview?: boolean;
};

export function PdfUpload({
  label,
  file,
  previewFile = null,
  currentUrl,
  hasStoredFile = false,
  onFileChange,
  onRemove,
  disabled = false,
  showPreview = true,
}: PdfUploadProps) {
  const hasPdf = Boolean(file || previewFile || currentUrl || hasStoredFile);

  if (!hasPdf) {
    return (
      <FileDropzone
        label={label}
        accept={["application/pdf"]}
        acceptLabel="PDF"
        maxSizeMB={5}
        disabled={disabled}
        onFiles={(files) => files[0] && onFileChange(files[0])}
      />
    );
  }

  const source = file ?? previewFile;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium leading-none">{label}</span>
      <div className="flex flex-wrap items-center gap-4 rounded-md border border-border bg-card p-3">
        {showPreview && source && <PdfPreview source={source} label={label} />}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-center gap-2">
            <FileText aria-hidden className="size-4 shrink-0 text-brand" />
            <p className="truncate text-sm font-semibold">{file ? file.name : "PDF guardado"}</p>
          </div>
          {file ? (
            <p className="text-xs text-muted-foreground">
              {(file.size / 1024 / 1024).toFixed(2)} MB · Se guardará al confirmar el formulario.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {previewFile ? "Archivo guardado · Vista previa protegida" : "Archivo guardado"}
            </p>
          )}
          <div>
            <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={onRemove}>
              <Trash2 aria-hidden /> Quitar PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
