"use client";

import { FormEvent, useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Plus, Save, Trash2 } from "lucide-react";
import {
  api,
  type CmsAboutSection,
  type CmsConceptVariant,
  type CmsContentPayload,
  type CmsHeroSlide,
  type CmsPageContent,
  type CmsPageKey,
  type CmsSelectedComment,
  type UploadFiles,
} from "@/lib/api";
import { PageHeader } from "../PageHeader";
import { ImageUpload } from "../ImageUpload";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { notifyError, notifySuccess } from "@/lib/alerts";

type CmsStatus = "draft" | "published";

type HomeSectionKey = "about" | "testimonials" | "courses" | "contact" | "footer";

type HomeSectionsForm = {
  about: { eyebrow: string; title: string; description: string };
  testimonials: { eyebrow: string; title: string };
  courses: {
    eyebrow: string;
    title: string;
    description: string;
    catalog_eyebrow: string;
    catalog_title: string;
    catalog_description: string;
    catalog_button_title: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    description: string;
    aside_title: string;
    email: string;
    location: string;
  };
  footer: { slogan: string; copyright: string };
};

type CmsForm = {
  first_text: string;
  title: string;
  subtitle: string;
  hero_image_url: string;
  concept_variant: CmsConceptVariant;
  marquee_labels: string;
  cta_title: string;
  cta_link: string;
  is_visible: boolean;
  status: CmsStatus;
  hero_slides: CmsHeroSlide[];
  about_sections: CmsAboutSection[];
  home_sections: HomeSectionsForm;
};
type FormErrors = Record<string, string>;

const EMPTY_HOME_SECTIONS: HomeSectionsForm = {
  about: { eyebrow: "", title: "", description: "" },
  testimonials: { eyebrow: "", title: "" },
  courses: {
    eyebrow: "",
    title: "",
    description: "",
    catalog_eyebrow: "",
    catalog_title: "",
    catalog_description: "",
    catalog_button_title: "",
  },
  contact: {
    eyebrow: "",
    title: "",
    description: "",
    aside_title: "",
    email: "",
    location: "",
  },
  footer: { slogan: "", copyright: "" },
};

const EMPTY_FORM: CmsForm = {
  first_text: "",
  title: "",
  subtitle: "",
  hero_image_url: "",
  concept_variant: "default",
  marquee_labels: "",
  cta_title: "",
  cta_link: "/cursos",
  is_visible: true,
  status: "draft",
  hero_slides: [],
  about_sections: [],
  home_sections: EMPTY_HOME_SECTIONS,
};

const EMPTY_SLIDE: CmsHeroSlide = {
  title: "",
  hero_subtitle: "",
  text: "",
  has_buttons: true,
  button1_link: "/cursos",
  button1_title: "Ver cursos",
  button2_link: "",
  button2_title: "",
  image_url: "",
  video_url: "",
};

type HomeSectionFieldDef = {
  key: HomeSectionKey;
  label: string;
  description: string;
  fields: { field: string; label: string; multiline?: boolean }[];
};

const HOME_SECTION_FIELDS: HomeSectionFieldDef[] = [
  {
    key: "about",
    label: "Concepto (pilares)",
    description: "Encabezado de la sección de pilares.",
    fields: [
      { field: "eyebrow", label: "Etiqueta" },
      {
        field: "title",
        label: "Título (usa un salto de línea para destacar la última línea)",
        multiline: true,
      },
      { field: "description", label: "Descripción", multiline: true },
    ],
  },
  {
    key: "testimonials",
    label: "Testimonios",
    description: "Encabezado de la sección de testimonios.",
    fields: [
      { field: "eyebrow", label: "Etiqueta" },
      {
        field: "title",
        label: "Título (usa un salto de línea para destacar la última línea)",
        multiline: true,
      },
    ],
  },
  {
    key: "courses",
    label: "Cursos",
    description: "Encabezado y llamada de catálogo.",
    fields: [
      { field: "eyebrow", label: "Etiqueta" },
      {
        field: "title",
        label: "Título (usa un salto de línea para destacar la última línea)",
        multiline: true,
      },
      { field: "description", label: "Descripción", multiline: true },
      { field: "catalog_eyebrow", label: "Etiqueta de catálogo" },
      { field: "catalog_title", label: "Título de catálogo" },
      { field: "catalog_description", label: "Descripción de catálogo", multiline: true },
      { field: "catalog_button_title", label: "Texto del botón de catálogo" },
    ],
  },
  {
    key: "contact",
    label: "Contacto",
    description: "Texto del bloque de contacto (el formulario se mantiene intacto).",
    fields: [
      { field: "eyebrow", label: "Etiqueta" },
      {
        field: "title",
        label: "Título (usa un salto de línea para destacar la última línea)",
        multiline: true,
      },
      { field: "description", label: "Descripción", multiline: true },
      { field: "aside_title", label: "Texto del lateral", multiline: true },
      { field: "email", label: "Correo" },
      { field: "location", label: "Ubicación" },
    ],
  },
  {
    key: "footer",
    label: "Footer",
    description: "Eslogan y línea de derechos.",
    fields: [
      { field: "slogan", label: "Eslogan" },
      { field: "copyright", label: "Derechos" },
    ],
  },
];

function pickSection<K extends HomeSectionKey>(
  data: CmsPageContent["home_sections"],
  key: K,
): HomeSectionsForm[K] {
  const defaults = EMPTY_HOME_SECTIONS[key];
  const value = data?.[key];
  if (!value) return { ...defaults };
  return Object.fromEntries(
    Object.entries(defaults).map(([field, fallback]) => [
      field,
      (value as Record<string, unknown>)[field] ?? fallback,
    ]),
  ) as HomeSectionsForm[K];
}

function toForm(data: CmsPageContent): CmsForm {
  return {
    first_text: data.first_text ?? "",
    title: data.title ?? "",
    subtitle: data.subtitle ?? "",
    hero_image_url: data.hero_image_url ?? "",
    concept_variant: data.concept_variant ?? "default",
    marquee_labels: (data.marquee_labels ?? []).join("\n"),
    cta_title: data.cta_title ?? "",
    cta_link: data.cta_link ?? "/cursos",
    is_visible: data.is_visible !== false,
    status: data.status === "published" ? "published" : "draft",
    hero_slides: (data.hero_slides ?? []).map((slide) => ({ ...EMPTY_SLIDE, ...slide })),
    about_sections: (data.about_sections ?? []).map((section) => ({ ...section })),
    home_sections: {
      about: pickSection(data.home_sections, "about"),
      testimonials: pickSection(data.home_sections, "testimonials"),
      courses: pickSection(data.home_sections, "courses"),
      contact: pickSection(data.home_sections, "contact"),
      footer: pickSection(data.home_sections, "footer"),
    },
  };
}

function isValidUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value, "https://tablaspintas.local");
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      ((value.startsWith("/") && !value.startsWith("//")) || /^https?:\/\//i.test(value))
    );
  } catch {
    return false;
  }
}

function validateForm(
  form: CmsForm,
  page: string,
  heroFile: File | null,
  slideFiles: (File | null)[],
): FormErrors {
  const errors: FormErrors = {};
  if (!heroFile && !isValidUrl(form.hero_image_url)) {
    errors.hero_image_url = "Usa una URL http(s) o una ruta que empiece con /.";
  }
  if (page !== "home") return errors;
  if (form.cta_link && !isValidUrl(form.cta_link)) {
    errors.cta_link = "Escribe una URL válida o una ruta como /cursos.";
  }

  form.hero_slides.forEach((slide, index) => {
    const image = slide.image_url?.trim() ?? "";
    const video = slide.video_url?.trim() ?? "";
    const hasFile = Boolean(slideFiles[index]);
    if (
      (!image && !video && !hasFile) ||
      (image && !isValidUrl(image)) ||
      (video && !isValidUrl(video))
    ) {
      errors[`hero_slides.${index}.media`] =
        "Agrega una imagen o video con URL http(s) válida, o una ruta que empiece con /.";
    }
    if (slide.has_buttons) {
      (["button1_link", "button2_link"] as const).forEach((field) => {
        const value = slide[field]?.trim() ?? "";
        if (value && !isValidUrl(value)) {
          errors[`hero_slides.${index}.${field}`] =
            "Escribe una URL válida o una ruta como /cursos.";
        }
      });
      if (slide.button1_title && !slide.button1_link) {
        errors[`hero_slides.${index}.button1_link`] = "Agrega el destino del primer botón.";
      }
      if (slide.button2_title && !slide.button2_link) {
        errors[`hero_slides.${index}.button2_link`] = "Agrega el destino del segundo botón.";
      }
    }
  });

  form.about_sections.forEach((section, index) => {
    if (!section.title.trim()) {
      errors[`about_sections.${index}.title`] = "Escribe el título de esta sección.";
    }
    if (!section.subtitle.trim()) {
      errors[`about_sections.${index}.subtitle`] = "Escribe el texto de esta sección.";
    }
    if (section.image_url && !isValidUrl(section.image_url)) {
      errors[`about_sections.${index}.image_url`] =
        "Usa una URL http(s) o una ruta que empiece con /.";
    }
  });
  return errors;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-sm font-semibold text-destructive">
      {message}
    </p>
  );
}

export function CmsPanel() {
  const [page, setPage] = useState<CmsPageKey>("home");
  const [form, setForm] = useState<CmsForm>(EMPTY_FORM);
  const [selectedComments, setSelectedComments] = useState<CmsSelectedComment[]>([]);
  const [heroFile, setHeroFile] = useState<File | null>(null);
  const [slideFiles, setSlideFiles] = useState<(File | null)[]>([]);
  const [aboutFiles, setAboutFiles] = useState<(File | null)[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const busy = loading || saving;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setHeroFile(null);
    setErrors({});
    setForm(EMPTY_FORM);
    setSelectedComments([]);
    setSlideFiles([]);
    setAboutFiles([]);
    api
      .contentForEdit(page)
      .then((data) => {
        if (cancelled) return;
        setForm(toForm(data));
        setSelectedComments(data.selected_comments ?? []);
        setSlideFiles((data.hero_slides ?? []).map(() => null));
        setAboutFiles((data.about_sections ?? []).map(() => null));
      })
      .catch((error) => {
        if (cancelled) return;
        void notifyError(
          "No pudimos cargar el contenido",
          error instanceof Error ? error.message : "Intenta de nuevo.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  function updateRoot<
    K extends keyof Pick<CmsForm, "first_text" | "title" | "subtitle" | "hero_image_url">,
  >(field: K, value: CmsForm[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function updateSlide<K extends keyof CmsHeroSlide>(
    index: number,
    field: K,
    value: CmsHeroSlide[K],
  ) {
    setForm((current) => ({
      ...current,
      hero_slides: current.hero_slides.map((slide, slideIndex) =>
        slideIndex === index ? { ...slide, [field]: value } : slide,
      ),
    }));
    setErrors((current) => {
      const next = { ...current };
      Object.keys(next).forEach((key) => {
        if (key.startsWith(`hero_slides.${index}.`)) delete next[key];
      });
      return next;
    });
  }

  function updateAbout(index: number, field: keyof CmsAboutSection, value: string) {
    setForm((current) => ({
      ...current,
      about_sections: current.about_sections.map((section, sectionIndex) =>
        sectionIndex === index ? { ...section, [field]: value } : section,
      ),
    }));
    setErrors((current) => {
      const key = `about_sections.${index}.${field}`;
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function updateHomeSection(section: HomeSectionKey, field: string, value: string) {
    setForm((current) => ({
      ...current,
      home_sections: {
        ...current.home_sections,
        [section]: { ...current.home_sections[section], [field]: value },
      } as HomeSectionsForm,
    }));
  }

  function setSlideFile(index: number, file: File | null) {
    setSlideFiles((current) => {
      const next = [...current];
      next[index] = file;
      return next;
    });
  }

  function setAboutFile(index: number, file: File | null) {
    setAboutFiles((current) => {
      const next = [...current];
      next[index] = file;
      return next;
    });
  }

  function moveItem<T>(items: T[], index: number, direction: -1 | 1) {
    const destination = index + direction;
    if (destination < 0 || destination >= items.length) return items;
    const next = [...items];
    [next[index], next[destination]] = [next[destination], next[index]];
    return next;
  }

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const nextErrors = validateForm(form, page, heroFile, slideFiles);
    setErrors(nextErrors);
    const firstError = Object.keys(nextErrors)[0];
    if (firstError) {
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLElement>(`[data-field-key="${firstError}"]`)?.focus();
      });
      return;
    }

    setSaving(true);
    try {
      const heroSlideFiles: File[] = [];
      const hero_slides = form.hero_slides.map((slide, index) => {
        const file = slideFiles[index] ?? null;
        const image_upload_index = file ? heroSlideFiles.length : undefined;
        if (file) heroSlideFiles.push(file);
        return {
          title: slide.title?.trim() ?? "",
          hero_subtitle: slide.hero_subtitle?.trim() ?? "",
          text: slide.text?.trim() ?? "",
          has_buttons: slide.has_buttons,
          button1_link: slide.button1_link?.trim() ?? "",
          button1_title: slide.button1_title?.trim() ?? "",
          button2_link: slide.button2_link?.trim() ?? "",
          button2_title: slide.button2_title?.trim() ?? "",
          image_url: slide.image_url?.trim() ?? "",
          video_url: slide.video_url?.trim() ?? "",
          image_upload_index,
        };
      });

      const aboutSectionFiles: File[] = [];
      const about_sections = form.about_sections.map((section, index) => {
        const file = aboutFiles[index] ?? null;
        const image_upload_index = file ? aboutSectionFiles.length : undefined;
        if (file) aboutSectionFiles.push(file);
        return {
          title: section.title.trim(),
          subtitle: section.subtitle.trim(),
          image_url: section.image_url?.trim() ?? "",
          image_upload_index,
        };
      });

      const isHome = page === "home";
      const payload: CmsContentPayload = {
        first_text: form.first_text.trim(),
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        hero_image_url: heroFile ? undefined : form.hero_image_url.trim(),
        concept_variant: form.concept_variant,
        marquee_labels: isHome
          ? form.marquee_labels
              .split("\n")
              .map((label) => label.trim())
              .filter(Boolean)
          : undefined,
        cta_title: isHome ? form.cta_title.trim() : undefined,
        cta_link: isHome ? form.cta_link.trim() : undefined,
        is_visible: isHome ? form.is_visible : undefined,
        status: form.status,
        home_sections: isHome ? form.home_sections : undefined,
        randomize_testimonials: isHome ? true : undefined,
        ...(isHome ? { hero_slides, about_sections } : {}),
      };

      const files: UploadFiles = {
        hero_image: heroFile ?? undefined,
        hero_slide_images: heroSlideFiles.length ? heroSlideFiles : undefined,
        about_section_images: aboutSectionFiles.length ? aboutSectionFiles : undefined,
      };

      const result = await api.updateContent(page, payload, files);
      setHeroFile(null);
      setSlideFiles([]);
      setAboutFiles([]);
      if (Object.keys(result).length) {
        setForm(toForm(result));
        setSelectedComments(result.selected_comments ?? []);
        setSlideFiles((result.hero_slides ?? []).map(() => null));
        setAboutFiles((result.about_sections ?? []).map(() => null));
      }
      void notifySuccess("Contenido guardado.");
    } catch (err) {
      void notifyError(
        "No se pudo guardar el contenido",
        err instanceof Error ? err.message : "Intenta de nuevo.",
      );
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { key: "first_text", label: "Texto superior" },
    { key: "title", label: "Título" },
    { key: "subtitle", label: "Subtítulo" },
  ] as const;

  return (
    <>
      <PageHeader title="CMS" description="Edita el contenido publicado sin desplegar código." />
      <Card>
        <CardHeader>
          <CardTitle>Contenido de página</CardTitle>
          <CardDescription>
            Edita textos, hero, secciones editoriales y prueba social de Home, Cursos y Productos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} noValidate className="grid gap-7" aria-busy={busy}>
            <div className="flex flex-col gap-2 sm:max-w-xs">
              <Label htmlFor="cms-page">Página</Label>
              <Select
                value={page}
                onValueChange={(value: CmsPageKey) => setPage(value)}
                disabled={saving}
              >
                <SelectTrigger id="cms-page">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="home">Home</SelectItem>
                  <SelectItem value="courses">Cursos</SelectItem>
                  <SelectItem value="products">Productos</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {loading && (
              <p role="status" className="text-sm text-muted-foreground">
                Cargando contenido de la página…
              </p>
            )}
            <fieldset disabled={busy} className="grid min-w-0 gap-5 border-0 p-0">
              <legend className="sr-only">Contenido principal</legend>
              {fields.map(({ key, label }) => (
                <div key={key} className="flex flex-col gap-2">
                  <Label htmlFor={`cms-${key}`}>{label}</Label>
                  {key === "subtitle" ? (
                    <Textarea
                      id={`cms-${key}`}
                      value={form[key]}
                      onChange={(event) => updateRoot(key, event.target.value)}
                    />
                  ) : (
                    <Input
                      id={`cms-${key}`}
                      value={form[key]}
                      onChange={(event) => updateRoot(key, event.target.value)}
                    />
                  )}
                </div>
              ))}
              <div data-field-key="hero_image_url" tabIndex={-1}>
                <ImageUpload
                  label="Imagen hero principal"
                  currentUrl={form.hero_image_url}
                  file={heroFile}
                  onFileChange={setHeroFile}
                  onRemove={() => {
                    setHeroFile(null);
                    updateRoot("hero_image_url", "");
                  }}
                  disabled={busy}
                />
              </div>
              <FieldError id="cms-hero-image-error" message={errors.hero_image_url} />
              <div className="flex flex-col gap-2 sm:max-w-xs">
                <Label htmlFor="cms-status">Estado</Label>
                <Select
                  value={form.status}
                  onValueChange={(value: CmsStatus) =>
                    setForm((current) => ({ ...current, status: value }))
                  }
                >
                  <SelectTrigger id="cms-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Borrador</SelectItem>
                    <SelectItem value="published">Publicado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </fieldset>

            {(page === "courses" || page === "products") && (
              <section aria-labelledby="cms-courses-hero-title" className="grid gap-4">
                <div>
                  <h2 id="cms-courses-hero-title" className="font-display text-2xl text-foreground">
                    Hero del catálogo
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    La variante visual se aplica cuando hay una imagen de hero publicada.
                  </p>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="cms-courses-concept-variant">Diseño de concepto</Label>
                    <Select
                      value={form.concept_variant}
                      onValueChange={(value: CmsConceptVariant) =>
                        setForm((current) => ({ ...current, concept_variant: value }))
                      }
                    >
                      <SelectTrigger id="cms-courses-concept-variant">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default">Clásico</SelectItem>
                        <SelectItem value="editorial">Editorial gastronómico</SelectItem>
                        <SelectItem value="grid">Cuadrícula visual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </section>
            )}

            {page === "home" && (
              <>
                <section aria-labelledby="cms-landing-settings-title" className="grid gap-4">
                  <div>
                    <h2
                      id="cms-landing-settings-title"
                      className="font-display text-2xl text-foreground"
                    >
                      Configuración de landing
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Controla estilo, franja informativa y llamada principal.
                    </p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="cms-concept-variant">Diseño de concepto</Label>
                      <Select
                        value={form.concept_variant}
                        onValueChange={(value: CmsConceptVariant) =>
                          setForm((current) => ({ ...current, concept_variant: value }))
                        }
                      >
                        <SelectTrigger id="cms-concept-variant">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="default">Alternado clásico</SelectItem>
                          <SelectItem value="editorial">Editorial gastronómico</SelectItem>
                          <SelectItem value="grid">Cuadrícula visual</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="cms-marquee-labels">Etiquetas de franja</Label>
                      <Textarea
                        id="cms-marquee-labels"
                        value={form.marquee_labels}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, marquee_labels: event.target.value }))
                        }
                        placeholder={"Composición visual\nCursos en vivo\nCertificados"}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="cms-cta-title">Texto del CTA</Label>
                      <Input
                        id="cms-cta-title"
                        value={form.cta_title}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, cta_title: event.target.value }))
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="cms-cta-link">Destino del CTA</Label>
                      <Input
                        id="cms-cta-link"
                        value={form.cta_link}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, cta_link: event.target.value }))
                        }
                        aria-invalid={Boolean(errors.cta_link)}
                      />
                      <FieldError id="cms-cta-link-error" message={errors.cta_link} />
                    </div>
                  </div>
                  <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-sm font-medium">
                    <input
                      type="checkbox"
                      className="size-5 accent-[#b54716]"
                      checked={form.is_visible}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, is_visible: event.target.checked }))
                      }
                    />
                    Mostrar landing publicada
                  </label>
                </section>

                <section aria-labelledby="cms-slides-title" className="grid gap-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h2 id="cms-slides-title" className="font-display text-2xl text-foreground">
                        Hero de la landing
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Cada slide necesita una imagen (subida o URL) o un video. El orden de esta
                        lista es el orden público.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11"
                      disabled={busy}
                      onClick={() => {
                        setForm((current) => ({
                          ...current,
                          hero_slides: [...current.hero_slides, { ...EMPTY_SLIDE }],
                        }));
                        setSlideFiles((current) => [...current, null]);
                      }}
                    >
                      <Plus aria-hidden /> Agregar slide
                    </Button>
                  </div>
                  {!form.hero_slides.length && (
                    <p className="rounded-md border border-dashed border-input p-4 text-sm text-muted-foreground">
                      Sin slides se usarán el título, subtítulo e imagen principal como hero de
                      respaldo.
                    </p>
                  )}
                  {form.hero_slides.map((slide, index) => {
                    const prefix = `hero_slides.${index}`;
                    const mediaErrorId = `cms-slide-${index}-media-error`;
                    return (
                      <fieldset
                        key={slide.id ?? `slide-${index}`}
                        disabled={busy}
                        className="grid min-w-0 gap-4 rounded-lg border border-border bg-background/40 p-4"
                      >
                        <legend className="px-2 font-display text-xl">Slide {index + 1}</legend>
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="min-h-11 min-w-11"
                            aria-label={`Subir slide ${index + 1}`}
                            disabled={index === 0 || busy}
                            onClick={() => {
                              setForm((current) => ({
                                ...current,
                                hero_slides: moveItem(current.hero_slides, index, -1),
                              }));
                              setSlideFiles((current) => moveItem(current, index, -1));
                            }}
                          >
                            <ChevronUp aria-hidden />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="min-h-11 min-w-11"
                            aria-label={`Bajar slide ${index + 1}`}
                            disabled={index === form.hero_slides.length - 1 || busy}
                            onClick={() => {
                              setForm((current) => ({
                                ...current,
                                hero_slides: moveItem(current.hero_slides, index, 1),
                              }));
                              setSlideFiles((current) => moveItem(current, index, 1));
                            }}
                          >
                            <ChevronDown aria-hidden />
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="min-h-11 min-w-11"
                            aria-label={`Eliminar slide ${index + 1}`}
                            onClick={() => {
                              setForm((current) => ({
                                ...current,
                                hero_slides: current.hero_slides.filter(
                                  (_, slideIndex) => slideIndex !== index,
                                ),
                              }));
                              setSlideFiles((current) =>
                                current.filter((_, slideIndex) => slideIndex !== index),
                              );
                              setErrors({});
                            }}
                          >
                            <Trash2 aria-hidden />
                          </Button>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="flex flex-col gap-2">
                            <Label htmlFor={`cms-slide-${index}-title`}>Título</Label>
                            <Textarea
                              id={`cms-slide-${index}-title`}
                              rows={2}
                              value={slide.title ?? ""}
                              onChange={(event) => updateSlide(index, "title", event.target.value)}
                              aria-describedby={`cms-slide-${index}-title-help`}
                            />
                            <p
                              id={`cms-slide-${index}-title-help`}
                              className="text-xs text-muted-foreground"
                            >
                              Usa un salto de línea para destacar la última línea en el hero.
                            </p>
                          </div>
                          <div className="flex flex-col gap-2">
                            <Label htmlFor={`cms-slide-${index}-subtitle`}>
                              Subtítulo del hero
                            </Label>
                            <Input
                              id={`cms-slide-${index}-subtitle`}
                              value={slide.hero_subtitle ?? ""}
                              onChange={(event) =>
                                updateSlide(index, "hero_subtitle", event.target.value)
                              }
                            />
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Label htmlFor={`cms-slide-${index}-text`}>Descripción</Label>
                          <Textarea
                            id={`cms-slide-${index}-text`}
                            value={slide.text ?? ""}
                            onChange={(event) => updateSlide(index, "text", event.target.value)}
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <ImageUpload
                            label="Imagen del slide"
                            currentUrl={slide.image_url ?? ""}
                            file={slideFiles[index] ?? null}
                            onFileChange={(file) => setSlideFile(index, file)}
                            onRemove={() => {
                              setSlideFile(index, null);
                              updateSlide(index, "image_url", "");
                            }}
                            disabled={busy}
                          />
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                          {(["image_url", "video_url"] as const).map((field) => (
                            <div key={field} className="flex flex-col gap-2">
                              <Label htmlFor={`cms-slide-${index}-${field}`}>
                                {field === "image_url" ? "URL de imagen" : "URL de video"}
                              </Label>
                              <Input
                                id={`cms-slide-${index}-${field}`}
                                data-field-key={`${prefix}.media`}
                                value={slide[field] ?? ""}
                                onChange={(event) => updateSlide(index, field, event.target.value)}
                                aria-invalid={Boolean(errors[`${prefix}.media`])}
                                aria-describedby={
                                  errors[`${prefix}.media`] ? mediaErrorId : undefined
                                }
                                placeholder="https://… o /uploads/…"
                              />
                            </div>
                          ))}
                        </div>
                        <FieldError id={mediaErrorId} message={errors[`${prefix}.media`]} />
                        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-sm font-medium">
                          <input
                            type="checkbox"
                            className="size-5 accent-[#b54716]"
                            checked={slide.has_buttons}
                            onChange={(event) =>
                              updateSlide(index, "has_buttons", event.target.checked)
                            }
                          />
                          Mostrar botones de acción
                        </label>
                        {slide.has_buttons && (
                          <div className="grid gap-4 md:grid-cols-2">
                            {([1, 2] as const).map((buttonNumber) => {
                              const titleField = `button${buttonNumber}_title` as const;
                              const linkField = `button${buttonNumber}_link` as const;
                              const errorId = `cms-slide-${index}-${linkField}-error`;
                              return (
                                <div
                                  key={buttonNumber}
                                  className="grid gap-3 rounded-md bg-card p-3"
                                >
                                  <div className="flex flex-col gap-2">
                                    <Label htmlFor={`cms-slide-${index}-${titleField}`}>
                                      Texto del botón {buttonNumber}
                                    </Label>
                                    <Input
                                      id={`cms-slide-${index}-${titleField}`}
                                      value={slide[titleField] ?? ""}
                                      onChange={(event) =>
                                        updateSlide(index, titleField, event.target.value)
                                      }
                                    />
                                  </div>
                                  <div className="flex flex-col gap-2">
                                    <Label htmlFor={`cms-slide-${index}-${linkField}`}>
                                      Destino del botón {buttonNumber}
                                    </Label>
                                    <Input
                                      id={`cms-slide-${index}-${linkField}`}
                                      data-field-key={`${prefix}.${linkField}`}
                                      value={slide[linkField] ?? ""}
                                      onChange={(event) =>
                                        updateSlide(index, linkField, event.target.value)
                                      }
                                      aria-invalid={Boolean(errors[`${prefix}.${linkField}`])}
                                      aria-describedby={
                                        errors[`${prefix}.${linkField}`] ? errorId : undefined
                                      }
                                      placeholder="/cursos"
                                    />
                                    <FieldError
                                      id={errorId}
                                      message={errors[`${prefix}.${linkField}`]}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </fieldset>
                    );
                  })}
                </section>

                <section aria-labelledby="cms-about-title" className="grid gap-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h2 id="cms-about-title" className="font-display text-2xl text-foreground">
                        Concepto editorial
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Las secciones alternan texto e imagen automáticamente en la landing.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11"
                      disabled={busy}
                      onClick={() => {
                        setForm((current) => ({
                          ...current,
                          about_sections: [
                            ...current.about_sections,
                            { title: "", subtitle: "", image_url: "" },
                          ],
                        }));
                        setAboutFiles((current) => [...current, null]);
                      }}
                    >
                      <Plus aria-hidden /> Agregar sección
                    </Button>
                  </div>
                  {form.about_sections.map((section, index) => {
                    const prefix = `about_sections.${index}`;
                    return (
                      <fieldset
                        key={section.id ?? `about-${index}`}
                        disabled={busy}
                        className="grid min-w-0 gap-4 rounded-lg border border-border bg-background/40 p-4"
                      >
                        <legend className="px-2 font-display text-xl">Sección {index + 1}</legend>
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="min-h-11 min-w-11"
                            aria-label={`Subir sección ${index + 1}`}
                            disabled={index === 0 || busy}
                            onClick={() => {
                              setForm((current) => ({
                                ...current,
                                about_sections: moveItem(current.about_sections, index, -1),
                              }));
                              setAboutFiles((current) => moveItem(current, index, -1));
                            }}
                          >
                            <ChevronUp aria-hidden />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="min-h-11 min-w-11"
                            aria-label={`Bajar sección ${index + 1}`}
                            disabled={index === form.about_sections.length - 1 || busy}
                            onClick={() => {
                              setForm((current) => ({
                                ...current,
                                about_sections: moveItem(current.about_sections, index, 1),
                              }));
                              setAboutFiles((current) => moveItem(current, index, 1));
                            }}
                          >
                            <ChevronDown aria-hidden />
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="min-h-11 min-w-11"
                            aria-label={`Eliminar sección ${index + 1}`}
                            onClick={() => {
                              setForm((current) => ({
                                ...current,
                                about_sections: current.about_sections.filter(
                                  (_, sectionIndex) => sectionIndex !== index,
                                ),
                              }));
                              setAboutFiles((current) =>
                                current.filter((_, sectionIndex) => sectionIndex !== index),
                              );
                              setErrors({});
                            }}
                          >
                            <Trash2 aria-hidden />
                          </Button>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Label htmlFor={`cms-about-${index}-title`}>Título</Label>
                          <Input
                            id={`cms-about-${index}-title`}
                            data-field-key={`${prefix}.title`}
                            value={section.title}
                            onChange={(event) => updateAbout(index, "title", event.target.value)}
                            aria-invalid={Boolean(errors[`${prefix}.title`])}
                            aria-describedby={
                              errors[`${prefix}.title`]
                                ? `cms-about-${index}-title-error`
                                : undefined
                            }
                          />
                          <FieldError
                            id={`cms-about-${index}-title-error`}
                            message={errors[`${prefix}.title`]}
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <Label htmlFor={`cms-about-${index}-subtitle`}>Texto</Label>
                          <Textarea
                            id={`cms-about-${index}-subtitle`}
                            data-field-key={`${prefix}.subtitle`}
                            value={section.subtitle}
                            onChange={(event) => updateAbout(index, "subtitle", event.target.value)}
                            aria-invalid={Boolean(errors[`${prefix}.subtitle`])}
                            aria-describedby={
                              errors[`${prefix}.subtitle`]
                                ? `cms-about-${index}-subtitle-error`
                                : undefined
                            }
                          />
                          <FieldError
                            id={`cms-about-${index}-subtitle-error`}
                            message={errors[`${prefix}.subtitle`]}
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <ImageUpload
                            label="Imagen de la sección"
                            currentUrl={section.image_url ?? ""}
                            file={aboutFiles[index] ?? null}
                            onFileChange={(file) => setAboutFile(index, file)}
                            onRemove={() => {
                              setAboutFile(index, null);
                              updateAbout(index, "image_url", "");
                            }}
                            disabled={busy}
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <Label htmlFor={`cms-about-${index}-image`}>
                            URL de imagen (opcional)
                          </Label>
                          <Input
                            id={`cms-about-${index}-image`}
                            data-field-key={`${prefix}.image_url`}
                            value={section.image_url ?? ""}
                            onChange={(event) =>
                              updateAbout(index, "image_url", event.target.value)
                            }
                            aria-invalid={Boolean(errors[`${prefix}.image_url`])}
                            aria-describedby={
                              errors[`${prefix}.image_url`]
                                ? `cms-about-${index}-image-error`
                                : undefined
                            }
                            placeholder="https://… o /uploads/…"
                          />
                          <FieldError
                            id={`cms-about-${index}-image-error`}
                            message={errors[`${prefix}.image_url`]}
                          />
                        </div>
                      </fieldset>
                    );
                  })}
                </section>

                {HOME_SECTION_FIELDS.map(({ key, label, description, fields: sectionFields }) => (
                  <section
                    key={key}
                    aria-labelledby={`cms-home-${key}-title`}
                    className="grid gap-4 rounded-lg border border-border bg-background/40 p-4"
                  >
                    <div>
                      <h2
                        id={`cms-home-${key}-title`}
                        className="font-display text-2xl text-foreground"
                      >
                        {label}
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      {sectionFields.map(({ field, label: fieldLabel, multiline }) => {
                        const value =
                          (form.home_sections[key] as Record<string, string>)[field] ?? "";
                        const fieldId = `cms-${key}-${field}`;
                        return (
                          <div
                            key={field}
                            className={`flex flex-col gap-2 ${multiline ? "md:col-span-2" : ""}`}
                          >
                            <Label htmlFor={fieldId}>{fieldLabel}</Label>
                            {multiline ? (
                              <Textarea
                                id={fieldId}
                                rows={2}
                                value={value}
                                onChange={(event) =>
                                  updateHomeSection(key, field, event.target.value)
                                }
                              />
                            ) : (
                              <Input
                                id={fieldId}
                                value={value}
                                onChange={(event) =>
                                  updateHomeSection(key, field, event.target.value)
                                }
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}

                <section aria-labelledby="cms-comments-title" className="grid gap-3">
                  <div>
                    <h2 id="cms-comments-title" className="font-display text-2xl text-foreground">
                      Testimonios seleccionados
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Al guardar Home, el backend vuelve a elegir y persistir hasta 3 comentarios
                      aleatorios con valoración 4 o 5 estrellas. La selección se mantiene hasta el
                      siguiente guardado.
                    </p>
                  </div>
                  {selectedComments.length > 0 ? (
                    <details className="rounded-md border border-border bg-background/40 p-3">
                      <summary className="cursor-pointer text-sm font-semibold">
                        Ver selección cargada ({selectedComments.length})
                      </summary>
                      <ul className="mt-3 grid gap-2 text-sm">
                        {selectedComments.map((comment) => (
                          <li key={comment.id} className="rounded bg-card p-2">
                            <strong>{comment.user_name}</strong>
                            {comment.course_title ? ` · ${comment.course_title}` : ""}
                            {comment.rating ? ` · ${"★".repeat(Math.round(comment.rating))}` : ""}
                            <code className="mt-1 block break-all text-xs text-muted-foreground">
                              {comment.id}
                            </code>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : (
                    <p className="rounded-md border border-dashed border-input p-4 text-sm text-muted-foreground">
                      Sin comentarios que cumplan el criterio (rating ≥ 4). El bloque público
                      mantendrá los testimonios por defecto.
                    </p>
                  )}
                </section>
              </>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" variant="brand" className="min-h-11" disabled={busy}>
                <Save aria-hidden /> {saving ? "Guardando…" : "Guardar contenido"}
              </Button>
              {saving && (
                <span role="status" className="text-sm text-muted-foreground">
                  Guardando cambios en el CMS…
                </span>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
