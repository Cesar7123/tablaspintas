"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { api, Faq } from "@/lib/api";
import { PageHeader } from "../PageHeader";
import { DataTable } from "../DataTable";
import { StatusBadge } from "../StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const emptyForm = {
  question: "",
  answer: "",
  position: "0",
  published: true,
};

type Status = { message: string; tone: "ok" | "error" } | null;

export function FaqsPanel() {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .adminFaqs()
      .then((data) => setFaqs([...data.faqs].sort((a, b) => a.position - b.position)))
      .catch((err: unknown) =>
        setStatus({
          message: err instanceof Error ? err.message : "No se pudieron cargar las preguntas.",
          tone: "error",
        }),
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const reset = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const editFaq = (faq: Faq) => {
    setEditingId(faq.id);
    setForm({
      question: faq.question,
      answer: faq.answer,
      position: String(faq.position ?? 0),
      published: Boolean(faq.published),
    });
    setStatus(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const body = {
      question: form.question.trim(),
      answer: form.answer.trim(),
      position: Math.max(0, Number(form.position) || 0),
      published: form.published,
    };
    try {
      if (editingId) {
        await api.updateFaq(editingId, body);
        setStatus({ message: "Pregunta actualizada.", tone: "ok" });
      } else {
        await api.createFaq(body);
        setStatus({ message: "Pregunta creada.", tone: "ok" });
      }
      reset();
      load();
    } catch (err) {
      setStatus({
        message: err instanceof Error ? err.message : "No se pudo guardar la pregunta.",
        tone: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (faq: Faq) => {
    setBusyId(faq.id);
    try {
      await api.updateFaq(faq.id, { published: !faq.published });
      setFaqs((current) =>
        current.map((item) => (item.id === faq.id ? { ...item, published: !faq.published } : item)),
      );
      setStatus({ message: faq.published ? "Pregunta despublicada." : "Pregunta publicada.", tone: "ok" });
    } catch (err) {
      setStatus({
        message: err instanceof Error ? err.message : "No se pudo cambiar el estado.",
        tone: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const removeFaq = async (faq: Faq) => {
    if (!window.confirm(`¿Eliminar la pregunta «${faq.question}»? Esta acción no se puede deshacer.`)) return;
    setBusyId(faq.id);
    try {
      await api.deleteFaq(faq.id);
      setFaqs((current) => current.filter((item) => item.id !== faq.id));
      setStatus({ message: "Pregunta eliminada.", tone: "ok" });
      if (editingId === faq.id) reset();
    } catch (err) {
      setStatus({
        message: err instanceof Error ? err.message : "No se pudo eliminar la pregunta.",
        tone: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Preguntas frecuentes"
        description="Administra las preguntas que se muestran en la página de cada curso."
      />
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>{editingId ? "Editar pregunta" : "Nueva pregunta"}</CardTitle>
          <CardDescription>
            {editingId
              ? "Actualiza la pregunta y guarda los cambios."
              : "Escribe la pregunta y su respuesta. Las publicadas aparecen en los cursos."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2 sm:col-span-2">
              <Label htmlFor="faq-question">Pregunta</Label>
              <Input
                id="faq-question"
                required
                value={form.question}
                onChange={(event) => setForm((current) => ({ ...current, question: event.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-2 sm:col-span-2">
              <Label htmlFor="faq-answer">Respuesta</Label>
              <Textarea
                id="faq-answer"
                required
                rows={4}
                value={form.answer}
                onChange={(event) => setForm((current) => ({ ...current, answer: event.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="faq-position">Orden</Label>
              <Input
                id="faq-position"
                type="number"
                min={0}
                value={form.position}
                onChange={(event) => setForm((current) => ({ ...current, position: event.target.value }))}
              />
            </div>
            <label htmlFor="faq-published" className="flex cursor-pointer items-center gap-2.5 self-end pb-2">
              <input
                id="faq-published"
                type="checkbox"
                className="size-4 cursor-pointer accent-[hsl(var(--brand))]"
                checked={form.published}
                onChange={(event) => setForm((current) => ({ ...current, published: event.target.checked }))}
              />
              <span className="text-sm">Publicar inmediatamente</span>
            </label>
            <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
              <Button type="submit" variant="brand" disabled={saving}>
                {editingId ? <Check aria-hidden /> : <Plus aria-hidden />}
                {saving ? "Guardando…" : editingId ? "Guardar cambios" : "Crear pregunta"}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={reset} disabled={saving}>
                  <X aria-hidden /> Cancelar
                </Button>
              )}
              {status && (
                <p
                  className={
                    status.tone === "ok"
                      ? "text-sm font-semibold text-[hsl(var(--success))]"
                      : "text-sm font-semibold text-destructive"
                  }
                  role={status.tone === "ok" ? "status" : "alert"}
                >
                  {status.message}
                </p>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
      <DataTable
        title="Preguntas existentes"
        description={`${faqs.length} preguntas`}
        columns={["Orden", "Pregunta", "Estado", "Acciones"]}
        loading={loading}
        emptyLabel="Todavía no hay preguntas registradas."
        rows={faqs.map((faq) => [
          <span key={`position-${faq.id}`} className="font-semibold">
            {faq.position}
          </span>,
          <p key={`question-${faq.id}`} className="max-w-md font-semibold">
            {faq.question}
          </p>,
          <StatusBadge key={`state-${faq.id}`} value={faq.published ? "published" : "draft"} />,
          <div key={`actions-${faq.id}`} className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => editFaq(faq)}
              aria-label={`Editar pregunta: ${faq.question}`}
            >
              <Pencil aria-hidden /> Editar
            </Button>
            <Button
              type="button"
              variant={faq.published ? "secondary" : "brand"}
              size="sm"
              disabled={busyId === faq.id}
              onClick={() => togglePublished(faq)}
            >
              {faq.published ? "Despublicar" : "Publicar"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="icon"
              disabled={busyId === faq.id}
              onClick={() => removeFaq(faq)}
              aria-label={`Eliminar pregunta: ${faq.question}`}
              title="Eliminar pregunta"
            >
              <Trash2 aria-hidden />
            </Button>
          </div>,
        ])}
      />
    </>
  );
}
