"use client";

import type { PDFDocumentLoadingTask } from "pdfjs-dist";
import { resolveAssetUrl } from "@/lib/api";

export type PdfSource = File | string;

const canvasRenderQueues = new WeakMap<HTMLCanvasElement, Promise<void>>();

export async function renderPdfPage(
  source: PdfSource,
  canvas: HTMLCanvasElement,
  scale: number,
): Promise<{ width: number; height: number }> {
  const previous = canvasRenderQueues.get(canvas) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const queued = previous.catch(() => undefined).then(() => current);
  canvasRenderQueues.set(canvas, queued);
  await previous.catch(() => undefined);

  let loadingTask: PDFDocumentLoadingTask | null = null;
  try {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    loadingTask = pdfjs.getDocument(
      typeof source === "string"
        ? { url: resolveAssetUrl(source) }
        : { data: await source.arrayBuffer() },
    );
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale });
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo preparar el lienzo del PDF.");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: context, canvas, viewport }).promise;
    return { width: viewport.width, height: viewport.height };
  } finally {
    try {
      if (loadingTask) await loadingTask.destroy();
    } finally {
      release();
      if (canvasRenderQueues.get(canvas) === queued) canvasRenderQueues.delete(canvas);
    }
  }
}
