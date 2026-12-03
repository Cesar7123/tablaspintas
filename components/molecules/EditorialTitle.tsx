import type { ReactNode } from "react";

function linesOf(value?: string) {
  return (value ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Renders a CMS title string using the site's editorial convention: a newline
 * splits lines and the final line is emphasized (`<em>`). When the title is
 * empty, the provided fallback (current literal copy) is rendered instead.
 * Parent headings style `em` via existing CSS; spans/ems are block-level.
 */
export function EditorialTitle({ title, fallback }: { title?: string; fallback?: ReactNode }) {
  const lines = linesOf(title);
  if (!lines.length) return fallback ?? null;
  return (
    <>
      {lines.map((line, index, all) =>
        index === all.length - 1 && all.length > 1 ? (
          <em key={`${line}-${index}`}>{line}</em>
        ) : (
          <span key={`${line}-${index}`}>{line}</span>
        ),
      )}
    </>
  );
}
