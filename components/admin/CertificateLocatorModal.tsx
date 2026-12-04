"use client";

import { KeyboardEvent, MouseEvent, useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { renderPdfPage, PdfSource } from "@/lib/pdf-render";
import type { CertificatePoint } from "@/lib/api";
import type { Placement } from "./CertificatePlacer";
import { notifyError } from "@/lib/alerts";

type Target = keyof Placement;

const TARGETS: { key: Target; label: string; marker: string; color: string }[] = [
  { key: "name", label: "Nombre del usuario", marker: "NOMBRE", color: "bg-[#C94A46] text-white" },
  { key: "signature", label: "Firma", marker: "FIRMA", color: "bg-[#F0B23E] text-[#34221b]" },
  { key: "date", label: "Fecha del diploma", marker: "FECHA", color: "bg-[#7BA45B] text-white" },
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const round1 = (value: number) => Math.round(value * 10) / 10;

function CertificateCanvas({
  source,
  placement,
  activeTarget,
  onPlace,
}: {
  source: PdfSource;
  placement: Placement;
  activeTarget: Target;
  onPlace: (target: Target, point: CertificatePoint) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    if (!canvasRef.current) return;
    renderPdfPage(source, canvasRef.current, 2)
      .then(() => {
        if (!cancelled) setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
          void notifyError(
            "No se pudo mostrar la página del PDF",
            "Cierra esta ventana e intenta cargar el archivo nuevamente.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [source]);

  const place = (event: MouseEvent<HTMLDivElement>) => {
    if (status !== "ready") return;
    const rect = surfaceRef.current?.getBoundingClientRect();
    if (!rect) return;
    onPlace(activeTarget, {
      x: round1(clamp((event.clientX - rect.left) / rect.width, 0, 1) * 100) / 100,
      y: round1(clamp((event.clientY - rect.top) / rect.height, 0, 1) * 100) / 100,
    });
  };

  return (
    <div className="relative mx-auto flex min-h-64 max-h-[min(68vh,760px)] w-full items-center justify-center overflow-auto rounded-lg border border-border bg-[#e8dfd2] p-3">
      <div
        ref={surfaceRef}
        onClick={place}
        className={cn(
          "relative max-h-full max-w-full",
          status === "ready" ? "cursor-crosshair" : "cursor-wait",
        )}
      >
        <canvas
          ref={canvasRef}
          className={cn(
            "block h-auto max-h-[calc(68vh-24px)] w-auto max-w-full rounded-sm shadow-md",
            status !== "ready" && "invisible",
          )}
        />
        {status === "loading" && (
          <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">
            Cargando página del certificado…
          </p>
        )}

        {status === "ready" &&
          TARGETS.map(({ key, marker, color }) => {
            const point = placement[key];
            if (!point) return null;
            return (
              <span
                key={key}
                aria-hidden
                className={cn(
                  "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-sm px-2 py-1 font-subtitle text-xs uppercase tracking-wide shadow-md ring-2 ring-card",
                  color,
                  activeTarget === key && "z-10 scale-110",
                )}
                style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
              >
                {marker}
              </span>
            );
          })}
      </div>
    </div>
  );
}

export function CertificateLocatorModal({
  source,
  placement,
  onApply,
  onClose,
}: {
  source: PdfSource;
  placement: Placement;
  onApply: (placement: Placement) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Placement>(placement);
  const [activeTarget, setActiveTarget] = useState<Target>("name");
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previousFocus.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus.current?.focus();
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const setCoordinate = (axis: keyof CertificatePoint, rawValue: string) => {
    if (rawValue.trim() === "") {
      setDraft((current) => ({ ...current, [activeTarget]: null }));
      return;
    }
    const value = round1(clamp(Number(rawValue) || 0, 0, 100)) / 100;
    const point = draft[activeTarget] ?? { x: 0.5, y: 0.5 };
    setDraft((current) => ({ ...current, [activeTarget]: { ...point, [axis]: value } }));
  };

  const activePoint = draft[activeTarget];
  const backdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-foreground/70 p-2 backdrop-blur-sm sm:p-6"
      onMouseDown={backdropClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="certificate-locator-title"
        aria-describedby="certificate-locator-description"
        onKeyDown={onKeyDown}
        className="flex max-h-[96vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-border bg-background shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-4 py-3 sm:px-6">
          <div>
            <h2
              id="certificate-locator-title"
              className="font-display text-xl font-semibold text-foreground"
            >
              Ubicar campos del certificado
            </h2>
            <p id="certificate-locator-description" className="mt-1 text-sm text-muted-foreground">
              Selecciona un campo y haz clic en la página para definir dónde aparecerá.
            </p>
          </div>
          <Button
            ref={closeRef}
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cerrar ventana de ubicación"
            onClick={onClose}
          >
            <X aria-hidden />
          </Button>
        </header>

        <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-3 sm:p-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <CertificateCanvas
            source={source}
            placement={draft}
            activeTarget={activeTarget}
            onPlace={(target, point) => setDraft((current) => ({ ...current, [target]: point }))}
          />
          <aside className="flex flex-col gap-4">
            <div
              className="flex flex-col gap-2"
              role="group"
              aria-label="Campo del certificado a ubicar"
            >
              {TARGETS.map(({ key, label, color }) => (
                <Button
                  key={key}
                  type="button"
                  variant={activeTarget === key ? "brand" : "outline"}
                  aria-pressed={activeTarget === key}
                  onClick={() => setActiveTarget(key)}
                  className="justify-start"
                >
                  <span
                    aria-hidden
                    className={cn("mr-1 size-2.5 rounded-full", color.split(" ")[0])}
                  />
                  {label}
                  {draft[key] && <Check aria-label="Ubicado" className="ml-auto" />}
                </Button>
              ))}
            </div>

            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-sm font-semibold text-foreground">
                Posición de {TARGETS.find((item) => item.key === activeTarget)?.label.toLowerCase()}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Centro del campo, medido desde la esquina superior izquierda.
              </p>
              <div className="mt-4 flex flex-col gap-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="modal-placement-x">Horizontal (%)</Label>
                  <div className="flex items-center gap-3">
                    <input
                      id="modal-placement-x"
                      type="range"
                      min={0}
                      max={100}
                      step={0.1}
                      value={activePoint ? round1(activePoint.x * 100) : 50}
                      onChange={(event) => setCoordinate("x", event.target.value)}
                      className="h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-[hsl(var(--brand))]"
                    />
                    <span className="w-14 shrink-0 text-right text-sm tabular-nums text-muted-foreground">
                      {activePoint ? `${round1(activePoint.x * 100).toFixed(1)}%` : "—"}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="modal-placement-y">Vertical (%)</Label>
                  <div className="flex items-center gap-3">
                    <input
                      id="modal-placement-y"
                      type="range"
                      min={0}
                      max={100}
                      step={0.1}
                      value={activePoint ? round1(activePoint.y * 100) : 50}
                      onChange={(event) => setCoordinate("y", event.target.value)}
                      className="h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-[hsl(var(--brand))]"
                    />
                    <span className="w-14 shrink-0 text-right text-sm tabular-nums text-muted-foreground">
                      {activePoint ? `${round1(activePoint.y * 100).toFixed(1)}%` : "—"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {Object.values(draft).filter(Boolean).length} de 3 campos ubicados. Las posiciones se
              guardan en el formulario al aplicar.
            </p>
          </aside>
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-border px-4 py-3 sm:flex-row sm:justify-end sm:px-6">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="button" variant="brand" onClick={() => onApply(draft)}>
            <Check aria-hidden /> Aplicar posiciones
          </Button>
        </footer>
      </div>
    </div>
  );
}
