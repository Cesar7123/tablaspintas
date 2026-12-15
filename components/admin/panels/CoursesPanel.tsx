"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  api,
  AdminCourse,
  Course,
  CourseModule,
  CoursePayload,
  fetchProtectedFile,
  resolveAssetUrl,
} from "@/lib/api";
import { useCoursesStore } from "@/lib/course-store";
import { closeAlert, confirmAction, notifyError, notifySuccess, showLoading } from "@/lib/alerts";
import { PageHeader } from "../PageHeader";
import { DataTable } from "../DataTable";
import { ImageUpload } from "../ImageUpload";
import { ImageGalleryUpload } from "../ImageGalleryUpload";
import { PdfUpload } from "../PdfUpload";
import { CertificatePlacer, Placement } from "../CertificatePlacer";
import { CourseContentEditor } from "../CourseContentEditor";
import { DateTime, toInputValue } from "../DateTime";
import { StatusBadge } from "../StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const emptyPlacement: Placement = { name: null, signature: null, date: null };

const emptyForm = {
  title: "",
  subtitle: "",
  description: "",
  instructor_name: "",
  price_mxn: "",
  duration_days: "30",
  occupancy: "25",
  date_of_transmission: "",
  google_meet_link: "",
  google_drive_recorded_link: "",
  thumbnail_url: "",
  published: false,
};

const REQUIRED_DETAIL_FIELDS = [
  "title",
  "instructor_name",
  "description",
  "date_of_transmission",
  "price_mxn",
  "duration_days",
  "occupancy",
] as const;

const errorText = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback;

function unwrapCourse(raw: AdminCourse | { course: AdminCourse }): AdminCourse {
  return "course" in raw && raw.course ? raw.course : (raw as AdminCourse);
}

async function fetchCourseDetail(id: string): Promise<AdminCourse> {
  try {
    return unwrapCourse(await api.adminCourse(id));
  } catch {
    return (await api.course(id)) as AdminCourse;
  }
}

function mergeCourse(summary: Course, detail: AdminCourse): AdminCourse {
  const merged: Record<string, unknown> = { ...summary };
  for (const [key, value] of Object.entries(detail)) {
    if (value !== undefined && value !== null) merged[key] = value;
  }
  return merged as AdminCourse;
}

function missingDetailFields(course: AdminCourse) {
  return REQUIRED_DETAIL_FIELDS.filter((key) => course[key] === undefined || course[key] === null);
}

export function CoursesPanel() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextPage, setNextPage] = useState(2);
  const [form, setForm] = useState(emptyForm);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [helpUrl, setHelpUrl] = useState("");
  const [helpFile, setHelpFile] = useState<File | null>(null);
  const [helpPreviewFile, setHelpPreviewFile] = useState<File | null>(null);
  const [hasStoredHelp, setHasStoredHelp] = useState(false);
  const [helpRemoved, setHelpRemoved] = useState(false);
  const [certificateUrl, setCertificateUrl] = useState("");
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const [certificatePreviewFile, setCertificatePreviewFile] = useState<File | null>(null);
  const [hasStoredCertificate, setHasStoredCertificate] = useState(false);
  const [certificateRemoved, setCertificateRemoved] = useState(false);
  const [placement, setPlacement] = useState<Placement>(emptyPlacement);
  const [saving, setSaving] = useState(false);
  const [loadingCourse, setLoadingCourse] = useState(false);
  const editRequest = useRef(0);
  const [busyCourseId, setBusyCourseId] = useState<string | null>(null);

  const loadFiles = (
    course: AdminCourse | null,
    previews: { help?: File | null; certificate?: File | null } = {},
  ) => {
    setGalleryUrls(course?.images ?? []);
    setGalleryFiles([]);
    setHelpUrl(course?.help_material_url ?? "");
    setHelpFile(null);
    setHelpPreviewFile(previews.help ?? null);
    setHasStoredHelp(
      Boolean(course?.help_material_url || course?.help_material_available || previews.help),
    );
    setHelpRemoved(false);
    setCertificateUrl(course?.pdf_base_certificate ?? "");
    setCertificateFile(null);
    setCertificatePreviewFile(previews.certificate ?? null);
    setHasStoredCertificate(Boolean(course?.pdf_base_certificate || previews.certificate));
    setCertificateRemoved(false);
    setPlacement(
      course?.certificate_layout
        ? {
            name: course.certificate_layout.name,
            signature: course.certificate_layout.signature,
            date: course.certificate_layout.date,
          }
        : emptyPlacement,
    );
  };

  const load = useCallback(() => {
    setLoading(true);
    api
      .adminCourses("limit=50&page=1")
      .then((data) => {
        setCourses(data.courses);
        setHasMore((data.pagination?.current_page ?? 1) < (data.pagination?.total_pages ?? 1));
        setNextPage((data.pagination?.current_page ?? 1) + 1);
      })
      .catch((err: unknown) => {
        setCourses([]);
        setHasMore(false);
        void notifyError("No se pudieron cargar los cursos", errorText(err, "Intenta de nuevo."));
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (key: keyof typeof emptyForm, value: string | boolean) =>
    setForm((current) => ({ ...current, [key]: value }));

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await api.adminCourses(`limit=50&page=${nextPage}`);
      setCourses((current) => [...current, ...data.courses]);
      setHasMore(
        (data.pagination?.current_page ?? nextPage) < (data.pagination?.total_pages ?? nextPage),
      );
      setNextPage((data.pagination?.current_page ?? nextPage) + 1);
    } catch (err) {
      void notifyError("No se pudieron cargar más cursos", errorText(err, "Intenta de nuevo."));
    } finally {
      setLoadingMore(false);
    }
  };

  const toForm = (course: Course) => ({
    title: course.title ?? "",
    subtitle: course.subtitle ?? "",
    description: course.description ?? "",
    instructor_name: course.instructor_name ?? "",
    price_mxn: String(course.price_mxn ?? ""),
    duration_days: String(course.duration_days ?? 30),
    occupancy: String(course.occupancy ?? 9999),
    date_of_transmission: course.date_of_transmission
      ? toInputValue(new Date(course.date_of_transmission), "datetime")
      : "",
    google_meet_link: course.google_meet_link ?? "",
    google_drive_recorded_link: course.google_drive_recorded_link ?? "",
    thumbnail_url: course.thumbnail_url ?? "",
    published: Boolean(course.published),
  });

  const payloadFromForm = (): CoursePayload => ({
    title: form.title,
    subtitle: form.subtitle,
    description: form.description,
    instructor_name: form.instructor_name,
    price_mxn: Number(form.price_mxn),
    duration_days: Number(form.duration_days),
    occupancy: Number(form.occupancy),
    date_of_transmission: new Date(form.date_of_transmission).toISOString(),
    google_meet_link: form.google_meet_link.trim() || undefined,
    google_drive_recorded_link: form.google_drive_recorded_link.trim() || undefined,
    thumbnail_url: thumbnailFile ? undefined : form.thumbnail_url,
    published: form.published,
  });

  const applyCourse = (
    course: AdminCourse,
    previews: { help?: File | null; certificate?: File | null },
  ) => {
    setForm(toForm(course));
    setThumbnailFile(null);
    setModules(course.course_content ?? []);
    loadFiles(course, previews);
  };

  const editCourse = async (course: Course) => {
    const request = ++editRequest.current;
    setLoadingCourse(true);
    showLoading("Cargando datos del curso…");
    try {
      const detail = await fetchCourseDetail(course.id);
      if (request !== editRequest.current) return;
      const full = mergeCourse(course, detail);
      const missing = missingDetailFields(full);
      if (missing.length) {
        throw new Error(`La API no devolvió: ${missing.join(", ")}.`);
      }
      let certificatePreviewError = "";
      const [helpPreview, certificatePreview] = await Promise.all([
        full.help_material_url || full.help_material_available
          ? fetchProtectedFile(
              `/courses/${encodeURIComponent(course.id)}/help-material`,
              `${course.title}-material-de-apoyo.pdf`,
            ).catch(() => null)
          : Promise.resolve(null),
        fetchProtectedFile(
          `/admin/courses/${encodeURIComponent(course.id)}/certificate-template`,
          `${course.title}-plantilla-certificado.pdf`,
        ).catch((err) => {
          certificatePreviewError = errorText(err, "Intenta cargar la plantilla nuevamente.");
          return null;
        }),
      ]);
      if (request !== editRequest.current) return;
      closeAlert();
      if (certificatePreviewError) {
        void notifyError(
          "No se pudo cargar la vista previa del certificado",
          certificatePreviewError,
        );
      }
      setEditingCourseId(course.id);
      applyCourse(full, { help: helpPreview, certificate: certificatePreview });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (request !== editRequest.current) return;
      closeAlert();
      await notifyError(
        "No se pudo cargar el curso",
        `${errorText(err, "Error desconocido.")} El formulario no se abrió para evitar guardar datos incompletos.`,
      );
    } finally {
      if (request === editRequest.current) setLoadingCourse(false);
    }
  };

  const cancelEdit = () => {
    editRequest.current += 1;
    closeAlert();
    setLoadingCourse(false);
    setEditingCourseId(null);
    setForm(emptyForm);
    setModules([]);
    setThumbnailFile(null);
    loadFiles(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (loadingCourse || saving) return;
    if (!form.date_of_transmission) {
      void notifyError("Falta la fecha", "Selecciona la fecha y hora de transmisión.");
      return;
    }
    if (modules.some((module) => !module.title.trim())) {
      void notifyError("Revisa el temario", "Cada módulo necesita un título.");
      return;
    }
    const hasCertificate = Boolean(certificateFile || hasStoredCertificate || certificateUrl);
    if (hasCertificate && !(placement.name && placement.signature && placement.date)) {
      void notifyError(
        "Ubicación incompleta",
        "Ubica el nombre, la firma y la fecha sobre el PDF del certificado.",
      );
      return;
    }
    const wasEditing = Boolean(editingCourseId);
    const title = form.title.trim();
    setSaving(true);
    try {
      const payload: CoursePayload = {
        ...payloadFromForm(),
        course_content: modules.map((module) => ({
          title: module.title.trim(),
          description: module.description.trim(),
          duration_minutes: Math.max(0, Number(module.duration_minutes) || 0),
        })),
        images_keep: galleryUrls,
        help_material_url: helpRemoved ? "" : helpFile ? undefined : helpUrl || undefined,
        pdf_base_certificate: certificateRemoved
          ? ""
          : certificateFile
            ? undefined
            : certificateUrl || undefined,
        certificate_layout:
          placement.name && placement.signature && placement.date
            ? {
                page: 1,
                name: placement.name,
                signature: placement.signature,
                date: placement.date,
              }
            : null,
      };
      const files = {
        thumbnail: thumbnailFile,
        images: galleryFiles,
        help_material: helpFile,
        certificate_base: certificateFile,
      };
      const response =
        wasEditing && editingCourseId
          ? await api.updateCourse(editingCourseId, payload, files)
          : await api.createCourse(payload, files);
      const saved = unwrapCourse(response);
      if (Object.keys(saved).length) {
        setEditingCourseId(saved.id ?? editingCourseId);
        applyCourse(saved, {});
      } else {
        setEditingCourseId(null);
        setForm(emptyForm);
        setThumbnailFile(null);
        setModules([]);
        loadFiles(null);
      }
      useCoursesStore.getState().invalidate();
      load();
      void notifySuccess(wasEditing ? "Curso actualizado" : "Curso creado", title);
    } catch (err) {
      void notifyError(
        wasEditing ? "No se pudo guardar el curso" : "No se pudo crear el curso",
        errorText(err, "Intenta de nuevo."),
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (course: Course) => {
    setBusyCourseId(course.id);
    try {
      await api.updateCourse(course.id, { published: !course.published });
      useCoursesStore.getState().invalidate();
      setCourses((current) =>
        current.map((item) =>
          item.id === course.id ? { ...item, published: !course.published } : item,
        ),
      );
      void notifySuccess(course.published ? "Curso despublicado" : "Curso publicado", course.title);
    } catch (err) {
      void notifyError("No se pudo cambiar el estado", errorText(err, "Intenta de nuevo."));
    } finally {
      setBusyCourseId(null);
    }
  };

  const removeCourse = async (course: Course) => {
    const confirmed = await confirmAction({
      title: "¿Eliminar el curso?",
      text: `«${course.title}» se eliminará y no se puede deshacer.`,
      confirmText: "Sí, eliminar",
      danger: true,
    });
    if (!confirmed) return;
    setBusyCourseId(course.id);
    try {
      await api.deleteCourse(course.id);
      useCoursesStore.getState().invalidate();
      setCourses((current) => current.filter((item) => item.id !== course.id));
      void notifySuccess("Curso eliminado", course.title);
      if (editingCourseId === course.id) cancelEdit();
    } catch (err) {
      void notifyError("No se pudo eliminar el curso", errorText(err, "Intenta de nuevo."));
    } finally {
      setBusyCourseId(null);
    }
  };

  const shortFields = [
    { key: "title", label: "Título", type: "text", optional: false },
    { key: "subtitle", label: "Subtítulo", type: "text", optional: false },
    { key: "instructor_name", label: "Instructor", type: "text", optional: false },
    { key: "price_mxn", label: "Precio MXN", type: "number", optional: false },
    { key: "duration_days", label: "Días de acceso", type: "number", optional: false },
    { key: "occupancy", label: "Cupos", type: "number", optional: false },
    { key: "date_of_transmission", label: "Fecha y hora", type: "datetime", optional: false },
    { key: "google_meet_link", label: "Enlace Google Meet", type: "url", optional: true },
    {
      key: "google_drive_recorded_link",
      label: "Enlace de grabación (Google Drive)",
      type: "url",
      optional: true,
    },
  ] as const;

  return (
    <>
      <PageHeader title="Cursos" description="Administra, edita y publica la oferta de cursos." />
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>{editingCourseId ? "Editar curso" : "Nuevo curso"}</CardTitle>
          <CardDescription>
            {editingCourseId
              ? "Actualiza la información del curso y guarda los cambios."
              : "Completa la información y publica cuando estés listo."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            {shortFields.map(({ key, label, type, optional }) =>
              type === "datetime" ? (
                <DateTime
                  key={key}
                  id={`course-${key}`}
                  label={optional ? `${label} (opcional)` : label}
                  mode="datetime"
                  required={!optional}
                  disabled={saving}
                  value={form[key]}
                  onChange={(value) => setField(key, value)}
                />
              ) : (
                <div key={key} className="flex flex-col gap-2">
                  <Label htmlFor={`course-${key}`}>
                    {label}
                    {optional ? " (opcional)" : ""}
                  </Label>
                  <Input
                    id={`course-${key}`}
                    required={!optional}
                    type={type}
                    min={type === "number" ? 0 : undefined}
                    step={key === "price_mxn" ? "0.01" : undefined}
                    value={form[key]}
                    onChange={(event) => setField(key, event.target.value)}
                  />
                </div>
              ),
            )}
            <ImageUpload
              className="sm:col-span-2"
              label="Imagen del curso"
              currentUrl={form.thumbnail_url}
              file={thumbnailFile}
              onFileChange={setThumbnailFile}
              onRemove={() => {
                setThumbnailFile(null);
                setField("thumbnail_url", "");
              }}
              disabled={saving}
            />
            <div className="flex flex-col gap-2 sm:col-span-2">
              <Label htmlFor="course-description">Descripción</Label>
              <Textarea
                id="course-description"
                required
                rows={4}
                value={form.description}
                onChange={(event) => setField("description", event.target.value)}
              />
            </div>
            <CourseContentEditor modules={modules} onChange={setModules} disabled={saving} />
            <div className="flex flex-col gap-4 sm:col-span-2">
              <p className="text-sm font-medium leading-none">Imágenes y materiales</p>
              <ImageGalleryUpload
                urls={galleryUrls}
                files={galleryFiles}
                onUrlsChange={setGalleryUrls}
                onFilesChange={setGalleryFiles}
                disabled={saving}
              />
              <PdfUpload
                label="Material de apoyo (PDF)"
                file={helpFile}
                previewFile={helpPreviewFile}
                currentUrl={helpUrl}
                hasStoredFile={hasStoredHelp}
                onFileChange={(file) => {
                  setHelpFile(file);
                  setHelpRemoved(false);
                }}
                onRemove={() => {
                  setHelpFile(null);
                  setHelpPreviewFile(null);
                  setHelpUrl("");
                  setHasStoredHelp(false);
                  setHelpRemoved(true);
                }}
                disabled={saving}
              />
              <PdfUpload
                label="PDF base del certificado"
                file={certificateFile}
                previewFile={certificatePreviewFile}
                currentUrl={certificateUrl}
                hasStoredFile={hasStoredCertificate}
                onFileChange={(file) => {
                  setCertificateFile(file);
                  setCertificateRemoved(false);
                  setPlacement(emptyPlacement);
                }}
                onRemove={() => {
                  setCertificateFile(null);
                  setCertificatePreviewFile(null);
                  setCertificateUrl("");
                  setHasStoredCertificate(false);
                  setCertificateRemoved(true);
                  setPlacement(emptyPlacement);
                }}
                disabled={saving}
              />
              {(certificateFile || certificatePreviewFile) && (
                <CertificatePlacer
                  source={certificateFile ?? certificatePreviewFile!}
                  placement={placement}
                  onChange={setPlacement}
                  disabled={saving}
                />
              )}
            </div>
            <label
              htmlFor="course-published"
              className="flex cursor-pointer items-center gap-2.5 sm:col-span-2"
            >
              <input
                id="course-published"
                type="checkbox"
                className="size-4 cursor-pointer accent-[hsl(var(--brand))]"
                checked={form.published}
                onChange={(event) => setField("published", event.target.checked)}
              />
              <span className="text-sm">Publicar inmediatamente</span>
            </label>
            <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
              <Button type="submit" variant="brand" disabled={saving || loadingCourse}>
                {editingCourseId ? <Check aria-hidden /> : <Plus aria-hidden />}
                {saving ? "Guardando…" : editingCourseId ? "Guardar cambios" : "Crear curso"}
              </Button>
              {editingCourseId && (
                <Button type="button" variant="outline" onClick={cancelEdit} disabled={saving}>
                  <X aria-hidden /> Cancelar
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
      <DataTable
        title="Cursos existentes"
        description={`${courses.length}${hasMore ? "+" : ""} cursos cargados`}
        columns={["Título", "Instructor", "Precio", "Transmisión", "Estado", "Acciones"]}
        loading={loading}
        emptyLabel="Todavía no hay cursos registrados."
        rows={courses.map((course) => [
          <div key={`title-${course.id}`} className="flex min-w-44 items-center gap-3">
            {course.thumbnail_url ? (
              <img
                src={resolveAssetUrl(course.thumbnail_url)}
                alt=""
                className="size-12 rounded-md object-cover"
              />
            ) : (
              <div
                aria-hidden
                className="flex size-12 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground"
              >
                TP
              </div>
            )}
            <div>
              <p className="font-semibold">{course.title}</p>
              {course.subtitle && (
                <p className="max-w-52 truncate text-xs text-muted-foreground">{course.subtitle}</p>
              )}
            </div>
          </div>,
          course.instructor_name,
          new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(
            course.price_mxn,
          ),
          course.date_of_transmission
            ? new Date(course.date_of_transmission).toLocaleString("es-MX", {
                dateStyle: "medium",
                timeStyle: "short",
              })
            : "—",
          <StatusBadge
            key={`state-${course.id}`}
            value={course.published ? "published" : "draft"}
          />,
          <div key={`actions-${course.id}`} className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loadingCourse}
              onClick={() => void editCourse(course)}
              aria-label={`Editar ${course.title}`}
            >
              <Pencil aria-hidden /> Editar
            </Button>
            <Button
              type="button"
              variant={course.published ? "secondary" : "brand"}
              size="sm"
              disabled={busyCourseId === course.id}
              onClick={() => togglePublished(course)}
            >
              {course.published ? "Despublicar" : "Publicar"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="icon"
              disabled={busyCourseId === course.id}
              onClick={() => removeCourse(course)}
              aria-label={`Eliminar ${course.title}`}
              title="Eliminar curso"
            >
              <Trash2 aria-hidden />
            </Button>
          </div>,
        ])}
      />
      {hasMore && !loading && (
        <div className="mt-4 flex justify-center">
          <Button type="button" variant="outline" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? "Cargando cursos…" : "Cargar más cursos"}
          </Button>
        </div>
      )}
    </>
  );
}
