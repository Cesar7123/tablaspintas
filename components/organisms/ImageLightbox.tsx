"use client";

import { useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type LightboxImage = { src: string; alt: string };

type ImageLightboxProps = {
  images: LightboxImage[];
  index: number;
  onClose: () => void;
  onIndexChange: (next: number) => void;
};

const navButtonClass =
  "absolute top-1/2 z-10 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-[#F4EADC]/15 text-[#F4EADC] backdrop-blur-sm transition-colors hover:bg-[#F4EADC]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0B23E]";

export function ImageLightbox({ images, index, onClose, onIndexChange }: ImageLightboxProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const current = images[index];
  const hasMultiple = images.length > 1;

  const goPrev = useCallback(() => {
    onIndexChange((index - 1 + images.length) % images.length);
  }, [index, images.length, onIndexChange]);

  const goNext = useCallback(() => {
    onIndexChange((index + 1) % images.length);
  }, [index, images.length, onIndexChange]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowLeft" && hasMultiple) {
        goPrev();
      } else if (event.key === "ArrowRight" && hasMultiple) {
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, hasMultiple, goPrev, goNext]);

  if (!current) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Visor de imágenes"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#3D3530]/90 p-4 backdrop-blur-sm sm:p-8"
      onClick={onClose}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
        aria-label="Cerrar visor"
        className="absolute right-4 top-4 z-10 flex size-11 items-center justify-center rounded-full bg-[#F4EADC]/15 text-[#F4EADC] transition-colors hover:bg-[#F4EADC]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0B23E]"
      >
        <X className="size-6" aria-hidden />
      </button>

      {hasMultiple && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            goPrev();
          }}
          aria-label="Imagen anterior"
          className={`${navButtonClass} left-3 sm:left-6`}
        >
          <ChevronLeft className="size-7" aria-hidden />
        </button>
      )}

      <img
        src={current.src}
        alt={current.alt || `Imagen ${index + 1} de ${images.length}`}
        className="max-h-[80vh] max-w-full rounded-xl object-contain shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      />

      {hasMultiple && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            goNext();
          }}
          aria-label="Imagen siguiente"
          className={`${navButtonClass} right-3 sm:right-6`}
        >
          <ChevronRight className="size-7" aria-hidden />
        </button>
      )}

      {hasMultiple && (
        <p
          className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-[#3D3530]/70 px-4 py-1.5 font-display text-sm text-[#F4EADC]"
          aria-live="polite"
        >
          {index + 1} / {images.length}
        </p>
      )}
    </div>
  );
}
