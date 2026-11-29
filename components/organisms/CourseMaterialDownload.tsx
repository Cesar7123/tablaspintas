"use client";

import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { ApiError, downloadProtectedFile } from "@/lib/api";

export function CourseMaterialDownload({
  courseId,
  courseTitle,
}: {
  courseId: string;
  courseTitle: string;
}) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  const downloadMaterial = async () => {
    if (downloading) return;
    setDownloading(true);
    setError("");
    try {
      await downloadProtectedFile(
        `/courses/${encodeURIComponent(courseId)}/help-material`,
        `${courseTitle}-material-de-apoyo.pdf`,
      );
    } catch (cause) {
      const status = cause instanceof ApiError ? cause.status : undefined;
      setError(
        status === 401
          ? "Inicia sesión para descargar el material."
          : status === 403
            ? "Tu compra debe estar completada para descargar el material."
            : status === 404
              ? "Este curso aún no tiene material disponible."
              : "No se pudo descargar el material. Intenta de nuevo.",
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={() => void downloadMaterial()}
        disabled={downloading}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#8C5A32] px-6 py-3 text-center font-display text-base font-bold text-[#FFF9EE] transition-colors duration-200 hover:bg-[#734a28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A32] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
      >
        {downloading ? (
          <LoaderCircle aria-hidden className="size-5 animate-spin" />
        ) : (
          <Download aria-hidden className="size-5" />
        )}
        {downloading ? "Descargando…" : "Descargar material de apoyo"}
      </button>
      {error && (
        <p className="max-w-xl text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
