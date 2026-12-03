"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import {
  api,
  type AdminEnrollment,
  type AdminEnrollmentAccessAction,
  type AdminPagination,
  type Course,
} from "@/lib/api";
import { PageHeader } from "../PageHeader";
import { DataTable } from "../DataTable";
import { StatusBadge } from "../StatusBadge";
import { notifyError, notifySuccess } from "@/lib/alerts";

const PAGE_SIZE = 20;

type Filters = {
  startDate: string;
  endDate: string;
  courseId: string;
};

type PendingAccessAction = {
  enrollment: AdminEnrollment;
  action: AdminEnrollmentAccessAction;
};

function getAccessStatus(enrollment: AdminEnrollment) {
  if (enrollment.access_status) return enrollment.access_status;
  const paymentStatus = enrollment.payment_status ?? enrollment.status;
  if (paymentStatus === "pending") return "pending";
  if (paymentStatus === "completed") return "active";
  return "inactive";
}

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
  const [pendingAccessAction, setPendingAccessAction] = useState<PendingAccessAction | null>(null);
  const [accessReason, setAccessReason] = useState("");
  const [savingAccess, setSavingAccess] = useState(false);
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);
  const accessDialogRef = useRef<HTMLDialogElement>(null);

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

  useEffect(() => {
    const dialog = accessDialogRef.current;
    if (!dialog) return;
    if (pendingAccessAction && !dialog.open) dialog.showModal();
    else if (!pendingAccessAction && dialog.open) dialog.close();
  }, [pendingAccessAction]);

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

  function beginAccessAction(
    enrollment: AdminEnrollment,
    action: AdminEnrollmentAccessAction,
  ) {
    setAccessReason("");
    setPendingAccessAction({ enrollment, action });
  }

  function closeAccessDialog() {
    if (savingAccess) return;
    setPendingAccessAction(null);
    setAccessReason("");
  }

  async function submitAccessAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pendingAccessAction || savingAccess) return;
    const reason = accessReason.trim();
    if (reason.length < 5) return;

    setSavingAccess(true);
    try {
      const result = await api.updateEnrollmentAccess(pendingAccessAction.enrollment.id, {
        action: pendingAccessAction.action,
        reason,
      });
      setPendingAccessAction(null);
      setAccessReason("");
      setReloadKey((current) => current + 1);
      const successTitle = {
        grant: "Acceso manual concedido",
        revoke: "Acceso revocado",
        restore: "Acceso restaurado",
      }[pendingAccessAction.action];
      void notifySuccess(
        successTitle,
        `Estado del pago: ${result.payment_status}.`,
      );
    } catch (actionError) {
      void notifyError(
        "No pudimos actualizar el acceso",
        actionError instanceof Error ? actionError.message : "Intenta de nuevo.",
      );
    } finally {
      setSavingAccess(false);
    }
  }

  const rows = enrollments.map((item, index) => [
    <span key={`user-${item.id ?? index}`} className="font-semibold">
      {item.user?.full_name || item.user_name || "—"}
    </span>,
    item.course?.title || item.course_title || "—",
    <StatusBadge key={`payment-${item.id ?? index}`} value={item.payment_status ?? item.status} />,
    <StatusBadge
      key={`access-${item.id ?? index}`}
      value={
        getAccessStatus(item) === "pending"
          ? "review"
          : getAccessStatus(item) === "active" && item.access_override === "granted"
            ? "manual_active"
            : getAccessStatus(item)
      }
    />,
    `${item.amount_paid ?? item.amount ?? 0} ${item.currency || "MXN"}`,
    item.enrolled_at || item.created_at
      ? new Date(item.enrolled_at || item.created_at || "").toLocaleDateString("es-MX")
      : "—",
    <div key={`actions-${item.id ?? index}`} className="flex flex-wrap gap-2">
      {getAccessStatus(item) === "pending" && item.payment_status === "pending" && (
        <button
          type="button"
          onClick={() => beginAccessAction(item, "grant")}
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-3 text-xs font-semibold text-white transition-colors hover:bg-brand/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Dar acceso
        </button>
      )}
      {getAccessStatus(item) !== "revoked" && (
        <button
          type="button"
          onClick={() => beginAccessAction(item, "revoke")}
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-destructive/40 px-3 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Quitar curso
        </button>
      )}
      {getAccessStatus(item) === "revoked" && (
        <button
          type="button"
          onClick={() => beginAccessAction(item, "restore")}
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-border px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Restaurar acceso
        </button>
      )}
    </div>,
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
        columns={["Alumno", "Curso", "Pago", "Acceso", "Monto", "Fecha", "Acciones"]}
        loading={loading}
        mobileStacked
        emptyLabel={
          error ? "No hay datos para mostrar." : "No hay inscripciones para estos filtros."
        }
        rows={rows}
      />
      <dialog
        ref={accessDialogRef}
        className="enrollment-access-dialog m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-0 text-foreground shadow-2xl"
        aria-labelledby="enrollment-access-title"
        onClose={() => {
          setPendingAccessAction(null);
          setAccessReason("");
        }}
      >
        {pendingAccessAction && (
          <div className="grid gap-5 p-5 sm:p-6">
            <div>
              <p className="font-subtitle text-xs uppercase tracking-[2px] text-brand">
                {pendingAccessAction.action === "grant"
                  ? "Concesión manual"
                  : pendingAccessAction.action === "revoke"
                    ? "Revocación de acceso"
                    : "Restaurar acceso"}
              </p>
              <h2
                id="enrollment-access-title"
                className="mt-2 font-display text-2xl text-foreground"
              >
                {pendingAccessAction.action === "grant"
                  ? "Dar acceso al curso"
                  : pendingAccessAction.action === "revoke"
                    ? "Quitar acceso al curso"
                    : "Restaurar acceso al curso"}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {pendingAccessAction.enrollment.user?.full_name || "Alumno"} ·{" "}
                {pendingAccessAction.enrollment.course?.title || "Curso"}
              </p>
            </div>
            <p className="rounded-lg border border-border bg-background p-3 text-sm text-muted-foreground">
              {pendingAccessAction.action === "grant"
                ? "El periodo de acceso inicia hoy. El estado del pago permanece sin cambios."
                : pendingAccessAction.action === "revoke"
                  ? "El curso dejará de aparecer en la cuenta del alumno. Se conservarán la inscripción, pagos y certificados."
                  : "Se reactivará el acceso según el estado del pago y el tiempo de acceso restante."}
            </p>
            <form onSubmit={submitAccessAction} className="grid gap-4">
              <div className="grid gap-2">
                <label htmlFor="enrollment-access-reason" className="text-sm font-semibold">
                  Motivo <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="enrollment-access-reason"
                  name="reason"
                  value={accessReason}
                  onChange={(event) => setAccessReason(event.target.value)}
                  minLength={5}
                  maxLength={500}
                  required
                  rows={3}
                  autoFocus={pendingAccessAction.action !== "revoke"}
                  aria-describedby="enrollment-access-reason-hint"
                  className="min-h-24 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <p id="enrollment-access-reason-hint" className="text-xs text-muted-foreground">
                  Escribe entre 5 y 500 caracteres. Se guardará en el historial administrativo.
                </p>
              </div>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeAccessDialog}
                  disabled={savingAccess}
                  autoFocus={pendingAccessAction.action === "revoke"}
                  className="inline-flex min-h-11 items-center justify-center rounded-md border border-border px-4 text-sm font-semibold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingAccess || accessReason.trim().length < 5}
                  className={`inline-flex min-h-11 items-center justify-center rounded-md px-4 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                    pendingAccessAction.action === "revoke"
                      ? "bg-destructive hover:bg-destructive/90"
                      : "bg-brand hover:bg-brand/90"
                  }`}
                >
                  {savingAccess
                    ? "Guardando…"
                    : pendingAccessAction.action === "grant"
                      ? "Conceder acceso"
                      : pendingAccessAction.action === "revoke"
                        ? "Quitar acceso"
                        : "Restaurar acceso"}
                </button>
              </div>
            </form>
          </div>
        )}
      </dialog>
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
