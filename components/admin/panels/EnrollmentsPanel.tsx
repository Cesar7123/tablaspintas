"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { api, type AdminEnrollment, type AdminPagination, type Course } from "@/lib/api";
import { PageHeader } from "../PageHeader";
import { DataTable } from "../DataTable";
import { StatusBadge } from "../StatusBadge";
import { notifyError } from "@/lib/alerts";

const PAGE_SIZE = 20;

type Filters = {
  startDate: string;
  endDate: string;
  courseId: string;
};

const EMPTY_PAGINATION: AdminPagination = {
  current_page: 1,
  total_pages: 1,
  total_count: 0,
};

export function EnrollmentsPanel() {
  const [enrollments, setEnrollments] = useState<AdminEnrollment[]>([]);
  const [pagination, setPagination] = useState<AdminPagination>(EMPTY_PAGINATION);
  const [courses, setCourses] = useState<Course[]>([]);
  const [filters, setFilters] = useState<Filters>({ startDate: "", endDate: "", courseId: "" });
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);

  const query = useMemo(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (filters.courseId) params.set("course_id", filters.courseId);
    if (filters.startDate) params.set("start_date", filters.startDate);
    if (filters.endDate) params.set("end_date", filters.endDate);
    return params.toString();
  }, [filters, page]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .adminEnrollments(query)
      .then((response) => {
        if (cancelled) return;
        setEnrollments(response.enrollments);
        setPagination(
          response.pagination ?? { ...EMPTY_PAGINATION, total_count: response.enrollments.length },
        );
      })
      .catch(() => {
        if (!cancelled) {
          const message = "No pudimos cargar las inscripciones. Intenta de nuevo.";
          setEnrollments([]);
          setPagination(EMPTY_PAGINATION);
          setError(message);
          void notifyError("No pudimos cargar las inscripciones", message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, reloadKey]);

  useEffect(() => {
    api
      .adminCourses("limit=100")
      .then((response) => setCourses(response.courses))
      .catch(() => setCourses([]));
  }, []);

  function updateFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function resetFilters() {
    setPage(1);
    setFilters({ startDate: "", endDate: "", courseId: "" });
  }

  function openDatePicker(input: HTMLInputElement | null) {
    input?.showPicker?.();
  }

  const rows = enrollments.map((item, index) => [
    <span key={`user-${item.id ?? index}`} className="font-semibold">
      {item.user?.full_name || item.user_name || "—"}
    </span>,
    item.course?.title || item.course_title || "—",
    <StatusBadge key={`status-${item.id ?? index}`} value={item.payment_status ?? item.status} />,
    `${item.amount_paid ?? item.amount ?? 0} ${item.currency || "MXN"}`,
    item.enrolled_at || item.created_at
      ? new Date(item.enrolled_at || item.created_at || "").toLocaleDateString("es-MX")
      : "—",
  ]);

  return (
    <>
      <PageHeader title="Inscripciones" description="Seguimiento de pagos, acceso y alumnos." />
      <section
        aria-label="Filtros de inscripciones"
        className="mb-5 grid gap-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:grid-cols-2 sm:p-5 lg:grid-cols-[minmax(11rem,1fr)_minmax(11rem,1fr)_minmax(15rem,1.4fr)_auto]"
      >
        <label
          htmlFor="enrollments-start-date"
          className="grid cursor-pointer gap-2 text-sm font-semibold text-foreground"
          onClick={() => openDatePicker(startDateRef.current)}
        >
          <span>Desde</span>
          <input
            ref={startDateRef}
            id="enrollments-start-date"
            type="date"
            value={filters.startDate}
            onChange={(event) => updateFilter("startDate", event.target.value)}
            onClick={(event) => event.stopPropagation()}
            className="h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm font-normal shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <label
          htmlFor="enrollments-end-date"
          className="grid cursor-pointer gap-2 text-sm font-semibold text-foreground"
          onClick={() => openDatePicker(endDateRef.current)}
        >
          <span>Hasta</span>
          <input
            ref={endDateRef}
            id="enrollments-end-date"
            type="date"
            value={filters.endDate}
            min={filters.startDate || undefined}
            onChange={(event) => updateFilter("endDate", event.target.value)}
            onClick={(event) => event.stopPropagation()}
            className="h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm font-normal shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <label
          htmlFor="enrollments-course"
          className="grid min-w-0 gap-2 text-sm font-semibold text-foreground"
        >
          <span>Curso</span>
          <span className="relative min-w-0">
            <select
              id="enrollments-course"
              value={filters.courseId}
              onChange={(event) => updateFilter("courseId", event.target.value)}
              className="h-11 w-full min-w-0 appearance-none rounded-md border border-input bg-background px-3 pr-10 text-sm font-normal shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Todos los cursos</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
          </span>
        </label>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex min-h-11 items-center justify-center gap-2 self-end rounded-md border border-border px-4 text-sm font-semibold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RotateCcw className="size-4" aria-hidden />
          Limpiar
        </button>
      </section>
      {error && (
        <div className="mb-5">
          <button
            type="button"
            className="rounded-md border border-border bg-background px-3 py-2 text-sm font-semibold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setReloadKey((current) => current + 1)}
          >
            Reintentar
          </button>
        </div>
      )}
      <DataTable
        columns={["Alumno", "Curso", "Pago", "Monto", "Fecha"]}
        loading={loading}
        mobileStacked
        emptyLabel={
          error ? "No hay datos para mostrar." : "No hay inscripciones para estos filtros."
        }
        rows={rows}
      />
      {!loading && pagination.total_pages > 1 && (
        <nav
          className="mt-4 flex flex-col items-stretch gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between sm:border-0 sm:bg-transparent sm:p-0"
          aria-label="Paginación de inscripciones"
        >
          <p className="text-center text-sm text-muted-foreground sm:text-left">
            Página {pagination.current_page} de {pagination.total_pages} · {pagination.total_count}{" "}
            registros
          </p>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
              aria-label="Página anterior"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(pagination.total_pages, current + 1))}
              disabled={page >= pagination.total_pages}
              aria-label="Página siguiente"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>
        </nav>
      )}
    </>
  );
}
