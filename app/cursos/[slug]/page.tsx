"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Navigation } from "@/components/organisms/Navigation";
import { CourseIncludesSection } from "@/components/organisms/CourseIncludesSection";
import { FaqSection } from "@/components/organisms/FaqSection";
import { CourseClosingCta } from "@/components/organisms/CourseClosingCta";
import { CourseAccessActions } from "@/components/organisms/CourseAccessActions";
import { isAdmin, useAuth } from "@/components/auth/AuthContext";
import { api, Certificate, Course, Enrollment } from "@/lib/api";
import { CourseGallery } from "@/components/organisms/CourseGallery";
import { CourseMaterialDownload } from "@/components/organisms/CourseMaterialDownload";
import { CourseComments } from "@/components/organisms/CourseComments";
import { notifyError } from "@/lib/alerts";

export default function CourseDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, isLoading: isAuthLoading, isInitialized } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [error, setError] = useState("");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [isAccessLoading, setIsAccessLoading] = useState(true);
  const [accessError, setAccessError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api
      .course(params.slug)
      .then((data) => {
        if (!cancelled) setCourse(data);
      })
      .catch((err) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "No pudimos cargar este curso.";
        setError(message);
        void notifyError("No pudimos cargar el curso", message);
      });
    return () => {
      cancelled = true;
    };
  }, [params.slug]);

  useEffect(() => {
    if (!isInitialized || isAuthLoading) return;
    let cancelled = false;
    setEnrollment(null);
    setCertificate(null);
    setAccessError("");

    if (!user) {
      setIsAccessLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setIsAccessLoading(true);
    Promise.allSettled([api.myCourses("limit=50"), api.certificates()])
      .then(([enrolledResult, certificatesResult]) => {
        if (cancelled) return;
        if (enrolledResult.status === "rejected") throw enrolledResult.reason;

        const courseId = params.slug.toLocaleLowerCase();
        const matchedEnrollment =
          enrolledResult.value.courses.find(
            (item) =>
              item.id?.toLocaleLowerCase() === courseId ||
              item.course_id?.toLocaleLowerCase() === courseId,
          ) ?? null;
        setEnrollment(matchedEnrollment);
        if (matchedEnrollment && certificatesResult.status === "fulfilled") {
          setCertificate(
            certificatesResult.value.certificates.find(
              (item) => item.course_id === matchedEnrollment.id,
            ) ?? null,
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          const message = "Recarga la página para validar tu acceso nuevamente.";
          setAccessError(message);
          void notifyError("No pudimos validar tu acceso", message);
        }
      })
      .finally(() => {
        if (!cancelled) setIsAccessLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, isInitialized, params.slug, user]);

  const isAccessStateLoading = !isInitialized || isAuthLoading || isAccessLoading;

  if (error)
    return (
      <>
        <Navigation solid />
        <main className="catalog-page">
          <button onClick={() => router.back()}>Volver</button>
        </main>
      </>
    );
  if (!course)
    return (
      <>
        <Navigation solid />
        <main className="min-h-screen overflow-hidden bg-[#F4EADC] text-[#3D3530]">
          <span className="sr-only" role="status" aria-live="polite">
            Cargando curso…
          </span>
          <section className="grid gap-8 bg-[#F5F2ED] p-5 md:grid-cols-[1.05fr_1fr] md:gap-12 md:p-12">
            <div className="h-[300px] animate-pulse rounded-2xl bg-[#E8DFD2] md:h-[450px]" />
            <div className="flex flex-col gap-5 pt-2">
              <div className="h-6 w-28 animate-pulse rounded-lg bg-[#E8DFD2]" />
              <div className="h-10 w-3/4 animate-pulse rounded-lg bg-[#E8DFD2]" />
              <div className="h-8 w-full animate-pulse rounded-lg bg-[#E8DFD2]" />
              <div className="h-16 w-full animate-pulse rounded-lg bg-[#E8DFD2]" />
              <div className="h-5 w-40 animate-pulse rounded-lg bg-[#E8DFD2]" />
              <div className="h-12 w-full animate-pulse rounded-lg bg-[#E8DFD2]" />
            </div>
          </section>
          <section className="border-t border-[#DCD8CB] bg-[#F5F2ED] p-5 md:p-12">
            <div className="h-8 w-48 animate-pulse rounded-lg bg-[#E8DFD2]" />
            <div className="mt-6 h-24 w-full animate-pulse rounded-lg bg-[#E8DFD2]" />
          </section>
        </main>
      </>
    );

  const modules = (course.course_content || []).filter((item) => item.title);
  const totalMinutes = modules.reduce((sum, item) => sum + (item.duration_minutes || 0), 0);
  const hasCourseAccess = Boolean(
    enrollment && (enrollment.status === "active" || enrollment.status === "completed"),
  );
  const canSeeHelpMaterial =
    course.help_material_available === true && (hasCourseAccess || isAdmin(user));
  return (
    <main className="min-h-screen overflow-hidden bg-[#F4EADC] text-[#3D3530]">
      <Navigation solid />
      <section className="grid gap-8 bg-[#F5F2ED] p-5 md:grid-cols-[1.05fr_1fr] md:gap-12 md:p-12">
        <CourseGallery course={course} />
        <div className="flex flex-col gap-5 pt-2">
          <span className="w-fit rounded-lg bg-[#F0B23E] px-3.5 py-1.5 font-display text-xs font-semibold text-[#F4EADC]">
            Curso en vivo
          </span>
          <h1 className="font-brand text-4xl leading-relaxed text-[#F0B23E] md:text-[42px]">
            {course.title}
          </h1>
          <p className="font-subtitle text-[22px] leading-[1.6] text-[#eb6c23]">
            {course.subtitle || course.description}
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 border-y border-[#DCD8CB] py-3 font-display text-sm">
            <span>{course.duration_days} días de acceso</span>
            <span> cupos limitados</span>
            <span>
              {new Date(course.date_of_transmission).toLocaleString("es-MX", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </span>
          </div>
          <p>
            Imparte <strong>{course.instructor_name}</strong>
          </p>
          {(!enrollment || enrollment.status === "pending" || enrollment.status === "expired") && (
            <strong className="font-brand text-4xl text-[#faa032]">
              ${Number(course.price_mxn).toLocaleString("es-MX")} MXN
            </strong>
          )}
          <CourseAccessActions
            course={course}
            enrollment={enrollment}
            certificate={certificate}
            isLoading={isAccessStateLoading}
            error={accessError}
            purchaseHref={`/checkout?course=${course.id}`}
          />
        </div>
      </section>
      <Detail title="Descripción">
        <p>{course.description}</p>
      </Detail>
      {canSeeHelpMaterial && (
        <section className="border-t border-[#DCD8CB] bg-[#F4EADC] px-5 py-8 md:px-12">
          <div className="mx-auto flex max-w-4xl flex-col gap-3">
            <h2 className="font-brand text-3xl text-[#7BA45B]">MATERIAL DEL CURSO</h2>
            <p className="font-display text-base text-[#8C5A32]">
              Descarga la guía y el material de apoyo en PDF.
            </p>
            <CourseMaterialDownload courseId={course.id} courseTitle={course.title} />
          </div>
        </section>
      )}
      {modules.length > 0 && (
        <section className="relative overflow-hidden bg-[#F4EADC] p-5 md:p-12">
          <div
            aria-hidden
            className="pointer-events-none absolute left-0 top-1/3 hidden h-2/3 w-40 text-[#E57A3A]/50 lg:block"
          >
            <svg
              viewBox="0 0 160 400"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              className="h-full w-full"
            >
              <path d="M40 10 C 90 60, 10 120, 60 180 S 120 300, 50 390" />
              <path d="M60 180 C 100 170, 130 150, 150 110" />
              <path d="M70 260 C 40 240, 20 260, 12 290" />
              <circle cx="150" cy="110" r="3" fill="#F0B23E" stroke="none" />
            </svg>
          </div>
          <div className="relative mx-auto max-w-4xl">
            <h2 className="font-brand text-4xl text-[#7BA45B] md:text-5xl leading-[2]">
              CONTENIDO DEL CURSO
            </h2>
            <p className="mt-3 font-display text-lg text-[#8C5A32]">
              {totalMinutes > 0
                ? `Sesión en vivo de ${formatDuration(totalMinutes)} con práctica guiada en tiempo real.`
                : "Sesión en vivo con práctica guiada en tiempo real."}
            </p>
            <ol className="mt-8 flex flex-col gap-4">
              {modules.map((item, index) => (
                <li
                  key={`${item.title}-${index}`}
                  className="flex gap-5 rounded-xl bg-[#FBF7F0] p-5 shadow-sm"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-[#C94A46] font-brand text-xl text-[#F4EADC]">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="font-subtitle text-2xl text-[#8C5A32]">{item.title}</h3>
                      {item.duration_minutes ? (
                        <span className="font-subtitle text-base text-[#8C5A32]/80">
                          {formatDuration(item.duration_minutes)}
                        </span>
                      ) : null}
                    </div>
                    {item.description && (
                      <p className="mt-2 font-display text-lg leading-relaxed text-[#8C5A32]">
                        {item.description}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
      <CourseIncludesSection />
      <CourseComments
        courseId={course.id}
        initialCount={course.total_comments || 0}
        hasPurchasedCourse={Boolean(
          enrollment && (enrollment.status === "active" || enrollment.status === "completed"),
        )}
        enrollmentStatus={enrollment?.status}
        isCheckingEnrollment={isAccessStateLoading}
        enrollmentError={accessError}
      />
      <FaqSection />
      <CourseClosingCta
        course={course}
        enrollment={enrollment}
        certificate={certificate}
        isLoading={isAccessStateLoading}
        error={accessError}
      />
    </main>
  );
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  if (!rest) return hours === 1 ? "1 hora" : `${hours} horas`;
  return `${hours} h ${rest} min`;
}

function Detail({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-[#DCD8CB] bg-[#F5F2ED] p-5 md:p-12">
      <h2 className="mb-6 font-brand text-3xl text-[#E57A3A]">{title}</h2>
      {children}
    </section>
  );
}
