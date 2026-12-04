import { useEffect, useState } from "react";
import type { Certificate, Course, Enrollment } from "@/lib/api";
import { CertificateDownload } from "@/components/organisms/CertificateDownload";

type CourseAccessActionsProps = {
  course: Course;
  enrollment: Enrollment | null;
  certificate: Certificate | null;
  isLoading: boolean;
  error?: string;
  purchaseHref?: string;
  purchaseLabel?: string;
  centered?: boolean;
};

const actionClass =
  "inline-flex min-h-12 items-center justify-center rounded-lg px-6 py-3 text-center font-display text-base font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A32] focus-visible:ring-offset-2";

export function CourseAccessActions({
  course,
  enrollment,
  certificate,
  isLoading,
  error,
  purchaseHref,
  purchaseLabel = "Inscribirme Ahora",
  centered = false,
}: CourseAccessActionsProps) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const updateClock = () => setNow(Date.now());
    updateClock();
    const interval = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const wrapperClass = centered ? "flex flex-wrap justify-center gap-3" : "flex flex-wrap gap-3";

  if (isLoading) {
    return (
      <p className="flex items-center gap-3 font-display text-base text-[#8C5A32]" role="status">
        <span
          aria-hidden
          className="size-5 animate-spin rounded-full border-2 border-[#8C5A32]/30 border-t-[#8C5A32]"
        />
        Validando tu acceso al curso…
      </p>
    );
  }

  if (error) return null;

  if (now === null) {
    return (
      <p className="flex items-center gap-3 font-display text-base text-[#8C5A32]" role="status">
        <span
          aria-hidden
          className="size-5 animate-spin rounded-full border-2 border-[#8C5A32]/30 border-t-[#8C5A32]"
        />
        Revisando disponibilidad…
      </p>
    );
  }

  if (enrollment?.status === "pending") {
    return (
      <p className="max-w-xl font-display text-base text-[#8C5A32]" role="status">
        Pago pendiente. Estamos esperando la confirmación de la pasarela. El acceso al curso aún no
        está disponible.
      </p>
    );
  }

  if (!enrollment || enrollment.status === "expired") {
    if (!purchaseHref) return null;
    return (
      <a
        href={purchaseHref}
        className={`${actionClass} bg-[#8C5A32] text-[#FFF9EE] hover:bg-[#734a28] focus-visible:ring-offset-[#F0B23E]`}
      >
        {purchaseLabel}
      </a>
    );
  }

  const sessionStart = new Date(course.date_of_transmission).getTime();
  const canJoinLive =
    Boolean(course.google_meet_link) &&
    Number.isFinite(sessionStart) &&
    now <= sessionStart + 60 * 60 * 1000;
  const canWatchRecording =
    Boolean(course.google_drive_recorded_link) && (!course.google_meet_link || !canJoinLive);

  return (
    <div className={wrapperClass}>
      {canJoinLive && (
        <a
          href={course.google_meet_link}
          target="_blank"
          rel="noreferrer"
          className={`${actionClass} bg-[#C94A46] text-[#FFF9EE] hover:bg-[#a83b38]`}
        >
          Ingresar a la llamada
        </a>
      )}
      {canWatchRecording && (
        <a
          href={course.google_drive_recorded_link}
          target="_blank"
          rel="noreferrer"
          className={`${actionClass} bg-[#8C5A32] text-[#FFF9EE] hover:bg-[#734a28]`}
        >
          Ver grabación
        </a>
      )}
      {!canJoinLive && !canWatchRecording && (
        <p className="max-w-xl font-display text-base text-[#8C5A32]" role="status">
          {course.google_meet_link
            ? "La grabación estará disponible pronto."
            : "El enlace de la sesión todavía no está disponible."}
        </p>
      )}
      {certificate ? (
        <CertificateDownload
          certificate={certificate}
          className={`${actionClass} bg-[#7BA45B] text-white hover:bg-[#648747] disabled:cursor-wait disabled:opacity-60`}
        />
      ) : enrollment.has_certificate ? (
        <span className="inline-flex min-h-12 items-center rounded-lg border border-[#8C5A32]/40 px-5 py-3 font-display text-sm text-[#8C5A32]">
          Certificado en preparación
        </span>
      ) : null}
    </div>
  );
}
