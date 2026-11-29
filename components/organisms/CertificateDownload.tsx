"use client";

import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { ApiError, type Certificate, downloadProtectedFile } from "@/lib/api";

export function CertificateDownload({
  certificate,
  className,
  label = "Descargar certificado",
}: {
  certificate: Certificate;
  className: string;
  label?: string;
}) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState("");

  if (certificate.pdf_available !== true) {
    return (
      <span className="inline-flex min-h-12 items-center rounded-lg border border-[#8C5A32]/40 px-5 py-3 font-display text-sm text-[#8C5A32]">
        Certificado en preparación
      </span>
    );
  }

  const download = async () => {
    if (isDownloading) return;
    setError("");
    setIsDownloading(true);
    try {
      await downloadProtectedFile(
        `/certificates/${encodeURIComponent(certificate.id)}/download`,
        `${certificate.certificate_code}.pdf`,
      );
    } catch (cause) {
      const status = cause instanceof ApiError ? cause.status : undefined;
      setError(
        status === 401
          ? "Inicia sesión para descargar tu certificado."
          : status === 403
            ? "No tienes acceso a este certificado."
            : status === 404
              ? "Certificado no encontrado."
              : "No se pudo descargar el certificado. Intenta de nuevo.",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <span className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void download()}
        disabled={isDownloading}
        className={className}
      >
        {isDownloading ? (
          <LoaderCircle aria-hidden className="mr-2 size-5 animate-spin" />
        ) : (
          <Download aria-hidden className="mr-2 size-5" />
        )}
        {isDownloading ? "Descargando…" : label}
      </button>
      {error && (
        <span className="text-left text-sm text-[#A6322F]" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
