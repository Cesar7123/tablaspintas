export type TrazoPlace =
  "left-top" | "left-bottom" | "right-top" | "right-bottom" | "left-mid" | "right-mid";

export function Trazo({ src, place }: { src: string; place: TrazoPlace }) {
  return (
    <span className="trazo" data-place={place} aria-hidden="true">
      <img src={`/trazos/${src}`} alt="" loading="lazy" decoding="async" draggable={false} />
    </span>
  );
}
