"use client";

import { MouseEvent, useEffect, useRef, useState } from "react";
import { Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { renderPdfPage, PdfSource } from "@/lib/pdf-render";
import type { CertificatePoint } from "@/lib/api";
import { CertificateLocatorModal } from "./CertificateLocatorModal";
import { notifyError } from "@/lib/alerts";

export type Placement = {
  name: CertificatePoint | null;
  signature: CertificatePoint | null;
  date: CertificatePoint | null;
};

type Target = keyof Placement;

const TARGETS: { key: Target; label: string; color: string }[] = [
  { key: "name", label: "Nombre", color: "bg-[#C94A46] text-white" },
  { key: "signature", label: "Firma", color: "bg-[#F0B23E] text-[#34221b]" },
  { key: "date", label: "Fecha", color: "bg-[#7BA45B] text-white" },
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const round1 = (value: number) => Math.round(value * 10) / 10;

type CertificatePlacerProps = {
  source: PdfSource;
  placement: Placement;
  onChange: (placement: Placement) => void;
  disabled?: boolean;
};

export function CertificatePlacer({
  source,
  placement,
  onChange,
  disabled = false,
}: CertificatePlacerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<Target>("name");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [locatorOpen, setLocatorOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    if (!canvasRef.current) return;
    renderPdfPage(source, canvasRef.current, 1.4)
      .then(() => {
        if (!cancelled) setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
          void notifyError(
            "No se pudo mostrar la vista previa del PDF",
            "Puedes ubicar los campos con los porcentajes inferiores.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [source]);

  const place = (event: MouseEvent<HTMLDivElement>) => {
    if (disabled || status !== "ready") return;
    const rect = surfaceRef.current?.getBoundingClientRect();
    if (!rect) return;
    const point = {
      x: round1(clamp((event.clientX - rect.left) / rect.width, 0, 1) * 100) / 100,
      y: round1(clamp((event.clientY - rect.top) / rect.height, 0, 1) * 100) / 100,
    };
    onChange({ ...placement, [target]: point });
  };

  const setCoordinate = (axis: keyof CertificatePoint, percent: string) => {
    const current = placement[target] ?? { x: 0.5, y: 0.5 };
    const value = round1(clamp(Number(percent) || 0, 0, 100)) / 100;
    onChange({ ...placement, [target]: { ...current, [axis]: value } });
  };

  const selected = placement[target];

  return (
    <div className="flex flex-col gap-4 rounded-md border border-border bg-card p-4">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold">Ubicación en el certificado</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => setLocatorOpen(true)}
          >
            <Maximize2 aria-hidden />
            Abrir ventana para ubicar
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Elige el campo a ubicar (nombre, firma o fecha) y haz clic sobre la página 1 del PDF.
          También puedes ajustar los porcentajes (0 a 100) con los deslizadores inferiores.
        </p>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Campo a ubicar">
        {TARGETS.map((item) => (
          <Button
            key={item.key}
            type="button"
            variant={target === item.key ? "brand" : "outline"}
            size="sm"
            aria-pressed={target === item.key}
            onClick={() => setTarget(item.key)}
          >
            Ubicar {item.label.toLowerCase()}
            {placement[item.key] ? " ✓" : ""}
          </Button>
        ))}
      </div>
      <div className="relative mx-auto w-full max-w-xl overflow-hidden rounded-md border border-input bg-[#F4EADC]">
        <div
          ref={surfaceRef}
          onClick={place}
          className={cn(
            "relative",
            status === "ready" && !disabled ? "cursor-crosshair" : "cursor-default",
          )}
        >
          <canvas
            ref={canvasRef}
            className={cn("block h-auto w-full", status !== "ready" && "invisible")}
          />
          {status === "loading" && (
            <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">
              Cargando vista previa…
            </p>
          )}
          {TARGETS.map((item) => {
            const point = placement[item.key];
            if (!point || status !== "ready") return null;
            return (
              <span
                key={item.key}
                aria-hidden
                className={cn(
                  "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-sm px-2 py-0.5 font-subtitle text-[11px] uppercase tracking-wide shadow-sm",
                  item.color,
                )}
                style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
              >
                {item.label}
              </span>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="placement-x">Posición horizontal (%)</Label>
          <div className="flex items-center gap-3">
            <input
              id="placement-x"
              type="range"
              min={0}
              max={100}
              step={0.1}
              disabled={disabled}
              value={selected ? round1(selected.x * 100) : 50}
              onChange={(event) => setCoordinate("x", event.target.value)}
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-[hsl(var(--brand))]"
            />
            <span className="w-14 shrink-0 text-right text-sm tabular-nums text-muted-foreground">
              {selected ? `${round1(selected.x * 100).toFixed(1)}%` : "—"}
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="placement-y">Posición vertical (%)</Label>
          <div className="flex items-center gap-3">
            <input
              id="placement-y"
              type="range"
              min={0}
              max={100}
              step={0.1}
              disabled={disabled}
              value={selected ? round1(selected.y * 100) : 50}
              onChange={(event) => setCoordinate("y", event.target.value)}
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-[hsl(var(--brand))]"
            />
            <span className="w-14 shrink-0 text-right text-sm tabular-nums text-muted-foreground">
              {selected ? `${round1(selected.y * 100).toFixed(1)}%` : "—"}
            </span>
          </div>
        </div>
      </div>
      {locatorOpen && (
        <CertificateLocatorModal
          source={source}
          placement={placement}
          onApply={(nextPlacement) => {
            onChange(nextPlacement);
            setLocatorOpen(false);
          }}
          onClose={() => setLocatorOpen(false)}
        />
      )}
    </div>
  );
}
