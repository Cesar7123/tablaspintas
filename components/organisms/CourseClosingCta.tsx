import type { Certificate, Course, Enrollment } from "@/lib/api";
import { CourseAccessActions } from "@/components/organisms/CourseAccessActions";

export function CourseClosingCta({
  course,
  enrollment,
  certificate,
  isLoading,
  error,
}: {
  course: Course;
  enrollment: Enrollment | null;
  certificate: Certificate | null;
  isLoading: boolean;
  error?: string;
}) {
  const date = new Date(course.date_of_transmission).toLocaleDateString("es-MX", {
    dateStyle: "long",
  });
  const price = `$${Number(course.price_mxn).toLocaleString("es-MX")} MXN`;
  const hasAccess = Boolean(
    enrollment && (enrollment.status === "active" || enrollment.status === "completed"),
  );
  const paymentPending = enrollment?.status === "pending";

  return (
    <section className="relative overflow-hidden bg-[#F0B23E] px-5 py-16 text-center md:px-12 md:py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 right-0 size-56 text-[#FFF9EE]/60"
      >
        <svg
          viewBox="0 0 220 220"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          className="h-full w-full"
        >
          <path d="M220 220 C 170 180, 190 120, 140 110 S 90 190, 40 200" />
          <path d="M190 210 C 180 160, 210 140, 220 100" />
          <path d="M150 110 C 150 80, 120 60, 110 30" />
        </svg>
      </div>
      <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-6">
        <h2 className="font-brand text-4xl text-[#FFF9EE] md:text-5xl !leading-[1.7]">
          {hasAccess
            ? "CONTINÚA CON TU CURSO"
            : paymentPending
              ? "ESTAMOS CONFIRMANDO TU PAGO"
              : "¿LISTO PARA CREAR TU OBRA MAESTRA?"}
        </h2>
        <p className="font-display text-xl text-[#FFF9EE]">
          {paymentPending
            ? "Tu inscripción aparecerá activa cuando la pasarela confirme el pago. Por ahora el curso todavía no está disponible."
            : hasAccess
              ? "Accede a tu sesión, grabación y certificado disponible."
              : `Cupos limitados para la sesión del ${date}.`}
        </p>
        <CourseAccessActions
          course={course}
          enrollment={enrollment}
          certificate={certificate}
          isLoading={isLoading}
          error={error}
          purchaseHref={`/checkout?course=${course.id}`}
          purchaseLabel={`Inscribirme Ahora — ${price}`}
          centered
        />
        {(!enrollment || enrollment.status === "expired") &&
          !isLoading &&
          !error && (
          <p className="font-display text-base text-[#FFF9EE]">
            Garantía de satisfacción · Pago seguro · Acceso inmediato
          </p>
        )}
      </div>
    </section>
  );
}
