"use client";

import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { CourseModule } from "@/lib/api";

type CourseContentEditorProps = {
  modules: CourseModule[];
  onChange: (modules: CourseModule[]) => void;
  disabled?: boolean;
};

export function CourseContentEditor({ modules, onChange, disabled = false }: CourseContentEditorProps) {
  const update = (index: number, patch: Partial<CourseModule>) =>
    onChange(modules.map((module, current) => (current === index ? { ...module, ...patch } : module)));

  const add = () => onChange([...modules, { title: "", description: "", duration_minutes: 30 }]);

  const remove = (index: number) => onChange(modules.filter((_, current) => current !== index));

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= modules.length) return;
    const next = [...modules];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <fieldset className="flex flex-col gap-3 sm:col-span-2" disabled={disabled}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <legend className="text-sm font-medium leading-none">Contenido del curso</legend>
        <Button type="button" variant="outline" size="sm" onClick={add}>
          <Plus aria-hidden /> Agregar módulo
        </Button>
      </div>
      {modules.length === 0 && (
        <p className="rounded-md border border-dashed border-input p-4 text-center text-sm text-muted-foreground">
          Todavía no hay módulos. Agrega el temario para mostrarlo en la página del curso.
        </p>
      )}
      {modules.map((module, index) => (
        <div key={index} className="grid gap-3 rounded-md border border-border bg-card p-4 sm:grid-cols-[auto_1fr_120px]">
          <span
            aria-hidden
            className="flex size-10 items-center justify-center rounded-md bg-[#C94A46] text-sm font-bold text-white sm:row-span-2"
          >
            {index + 1}
          </span>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`module-${index}-title`}>Título del módulo</Label>
            <Input
              id={`module-${index}-title`}
              required
              value={module.title}
              onChange={(event) => update(index, { title: event.target.value })}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`module-${index}-duration`}>Duración (min)</Label>
            <Input
              id={`module-${index}-duration`}
              type="number"
              min={0}
              step={5}
              value={module.duration_minutes ?? 0}
              onChange={(event) => update(index, { duration_minutes: Number(event.target.value) })}
            />
          </div>
          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor={`module-${index}-description`}>Descripción</Label>
            <Textarea
              id={`module-${index}-description`}
              rows={2}
              value={module.description}
              onChange={(event) => update(index, { description: event.target.value })}
            />
          </div>
          <div className="flex items-center gap-2 sm:col-span-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Subir módulo ${index + 1}`}
              disabled={index === 0}
              onClick={() => move(index, -1)}
            >
              <ChevronUp aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Bajar módulo ${index + 1}`}
              disabled={index === modules.length - 1}
              onClick={() => move(index, 1)}
            >
              <ChevronDown aria-hidden />
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="ml-auto"
              onClick={() => remove(index)}
            >
              <Trash2 aria-hidden /> Quitar
            </Button>
          </div>
        </div>
      ))}
    </fieldset>
  );
}
