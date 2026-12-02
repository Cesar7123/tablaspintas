"use client";

import { useEffect, useRef, useState } from "react";
import { renderPdfPage, PdfSource } from "@/lib/pdf-render";
import { cn } from "@/lib/utils";
import { notifyError } from "@/lib/alerts";

export function PdfPreview({ source, label }: { source: PdfSource; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setErrorMessage("");
    if (!canvasRef.current) return;
    renderPdfPage(source, canvasRef.current, 0.6)
      .then(() => {
        if (!cancelled) setStatus("ready");
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          const message = error instanceof Error ? error.message : "Error desconocido";
          setErrorMessage(message);
          setStatus("error");
          void notifyError("No se pudo mostrar la vista previa del PDF", message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [source]);

  return (
    <div className="relative h-40 w-28 shrink-0 overflow-hidden rounded-md border border-input bg-[#F4EADC]">
      <canvas
        ref={canvasRef}
        aria-label={`Vista previa de ${label}`}
        role="img"
        data-preview-error={status === "error" ? errorMessage : undefined}
        className={cn(
          "block h-auto max-h-full w-full object-contain",
          status !== "ready" && "invisible",
        )}
      />
      {status === "loading" && (
        <p className="absolute inset-0 grid place-items-center text-[11px] text-muted-foreground">
          Cargando…
        </p>
      )}
    </div>
  );
}
