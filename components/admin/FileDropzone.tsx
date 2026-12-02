"use client";

import { DragEvent, KeyboardEvent, useId, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type FileDropzoneProps = {
  label: string;
  accept: string[];
  acceptLabel: string;
  maxSizeMB: number;
  multiple?: boolean;
  disabled?: boolean;
  hint?: string;
  onFiles: (files: File[]) => void;
};

export function FileDropzone({
  label,
  accept,
  acceptLabel,
  maxSizeMB,
  multiple = false,
  disabled = false,
  hint,
  onFiles,
}: FileDropzoneProps) {
  const labelId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = (files: File[]) => {
    if (!files.length) return;
    const valid: File[] = [];
    let invalidMessage: string | null = null;
    for (const file of files) {
      if (!accept.includes(file.type)) {
        invalidMessage = `«${file.name}» no es un formato permitido. Usa ${acceptLabel}.`;
      } else if (file.size > maxSizeMB * 1024 * 1024) {
        invalidMessage = `«${file.name}» supera ${maxSizeMB} MB.`;
      } else {
        valid.push(file);
      }
    }
    setError(invalidMessage);
    if (valid.length) onFiles(multiple ? valid : valid.slice(0, 1));
  };

  const open = () => {
    if (!disabled) inputRef.current?.click();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open();
    }
  };

  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) setDragging(true);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (!disabled) pick(Array.from(event.dataTransfer.files));
  };

  return (
    <div className="flex flex-col gap-2">
      <Label id={labelId}>{label}</Label>
      <input
        ref={inputRef}
        type="file"
        accept={accept.join(",")}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        disabled={disabled}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          pick(files);
        }}
      />
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-labelledby={labelId}
        aria-disabled={disabled}
        onClick={open}
        onKeyDown={onKeyDown}
        onDragEnter={onDragOver}
        onDragOver={onDragOver}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed p-4 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
          dragging ? "border-brand bg-brand/5" : "border-input bg-card hover:bg-accent/40",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        <ImagePlus aria-hidden className="size-7 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          {dragging ? "Suelta el archivo aquí" : "Arrastra archivos o haz clic para elegirlos"}
        </p>
        <p className="text-xs text-muted-foreground">
          {hint ?? `${acceptLabel} · máx. ${maxSizeMB} MB`}
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Validación en navegador solo mejora experiencia; servidor debe validar tipo, contenido y tamaño.
      </p>
    </div>
  );
}
