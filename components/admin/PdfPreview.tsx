"use client";

import { useEffect, useRef, useState } from "react";
import { resolveAssetUrl } from "@/lib/api";
import { renderPdfPage, PdfSource } from "@/lib/pdf-render";
import { cn } from "@/lib/utils";

export function PdfPreview({ source, label }: { source: PdfSource; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    setStatus("loading");
    setErrorMessage("");
    setFallbackUrl(null);
    if (!canvasRef.current) return;
    if (typeof source !== "string") {
      objectUrl = URL.createObjectURL(source);
      setFallbackUrl(objectUrl);
    } else {
      setFallbackUrl(resolveAssetUrl(source));
    }
    renderPdfPage(source, canvasRef.current, 0.6)
      .then(() => {
        if (!cancelled) setStatus("ready");
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Error desconocido");
          setStatus("error");
        }
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [source]);

  return (
    <div className="relative h-40 w-28 shrink-0 overflow-hidden rounded-md border border-input bg-[#F4EADC]">
      <canvas
        ref={canvasRef}
        aria-label={`Vista previa de ${label}`}
        role="img"
        data-preview-error={status === "error" ? errorMessage : undefined}
        className={cn("block h-auto max-h-full w-full object-contain", status !== "ready" && "invisible")}
      />
      {status === "loading" && (
        <p className="absolute inset-0 grid place-items-center text-[11px] text-muted-foreground">Cargando…</p>
      )}
      {status === "error" && (
        fallbackUrl ? (
          <>
            <iframe
              title={`Vista previa de ${label}`}
              src={`${fallbackUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
              className="absolute inset-0 size-full border-0"
            />
            <span className="absolute bottom-0 inset-x-0 bg-card/90 px-1 py-0.5 text-center text-[9px] text-muted-foreground">
              Vista previa alternativa
            </span>
          </>
        ) : (
          <p role="alert" className="absolute inset-0 grid place-items-center p-2 text-center text-[11px] text-muted-foreground">
            {errorMessage || "No se pudo mostrar la vista previa"}
          </p>
        )
      )}
    </div>
  );
}
