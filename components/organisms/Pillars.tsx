import { ImageFrame } from "../atoms/ImageFrame";
import { SectionHeader } from "../molecules/SectionHeader";
import { pillars } from "../../lib/content";
import { resolveAssetUrl, type CmsAboutSection, type CmsConceptVariant } from "../../lib/api";

export function Pillars({
  sections,
  variant = "default",
}: {
  sections?: CmsAboutSection[];
  variant?: CmsConceptVariant;
}) {
  const items: CmsAboutSection[] = sections?.length
    ? sections
    : pillars.map((pillar) => ({
        title: pillar.title,
        subtitle: pillar.text,
        image_url: pillar.image,
      }));

  return (
    <section id="nosotros" className="section about">
      <SectionHeader
        eyebrow="Nuestro concepto"
        description="Cada tabla es una obra de arte que combina selección cuidadosa, curación experta y composición visual impecable."
      >
        Tres pilares del
        <br />
        <em>arte culinario</em>
      </SectionHeader>
      <div className="pillars">
        {items.map((section, index) => (
          <article
            className={`pillar pillar-${variant} ${index % 2 ? "reverse" : ""}`}
            key={section.id ?? `${section.title}-${index}`}
          >
            <div className="pillar-copy">
              <span className="number">TP / {String(index + 1).padStart(2, "0")}</span>
              <h3>{section.title}</h3>
              <p>{section.subtitle}</p>
            </div>
            <ImageFrame
              src={resolveAssetUrl(section.image_url) || pillars[index % pillars.length].image}
              alt={section.title}
            />
          </article>
        ))}
      </div>
    </section>
  );
}
