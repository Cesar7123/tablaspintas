import { Navigation } from "./Navigation";

export function InteriorHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title?: React.ReactNode;
  description?: string;
}) {
  return (
    <>
      <Navigation solid />
      <header className="interior-hero">
        {eyebrow && <p className="eyebrow mustard-text">{eyebrow}</p>}
        {title && <h1>{title}</h1>}
        {description && <p>{description}</p>}
      </header>
    </>
  );
}
