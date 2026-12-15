import { ImageFrame } from "../atoms/ImageFrame";
import { Trazo } from "../atoms/Trazo";
import { SectionHeader } from "../molecules/SectionHeader";
import { EditorialTitle } from "../molecules/EditorialTitle";
import {
  resolveAssetUrl,
  type CmsAboutSection,
  type CmsConceptVariant,
  type HomeSectionCopy,
} from "../../lib/api";

export function Pillars({
  sections = [],
  variant = "default",
  copy,
}: {
  sections?: CmsAboutSection[];
  variant?: CmsConceptVariant;
  copy?: HomeSectionCopy;
}) {
  if (!sections.length) return null;
  const grid = variant === "grid";

  return (
    <section id="nosotros" className="section about trazo-host">
      <Trazo src="tabla_marron.svg" place="right-top" />
      <Trazo src="queso_a.svg" place="left-bottom" />
      <Trazo src="fig_a.svg" place="right-bottom" />
      <SectionHeader eyebrow={copy?.eyebrow} description={copy?.description}>
        <EditorialTitle title={copy?.title} />
      </SectionHeader>
      {grid ? (
        <div className="pillars-grid">
          {sections.map((section, index) => {
            const image = resolveAssetUrl(section.image_url);
            return (
              <article className="pillar-card" key={section.id ?? `${section.title}-${index}`}>
                {image && <ImageFrame src={image} alt={section.title} />}
                <div className="pillar-card-copy">
                  <span className="number">TP / {String(index + 1).padStart(2, "0")}</span>
                  <h3>{section.title}</h3>
                  <p>{section.subtitle}</p>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="pillars">
          {sections.map((section, index) => {
            const image = resolveAssetUrl(section.image_url);
            return (
              <article
                className={`pillar pillar-${variant} ${index % 2 ? "reverse" : ""}`}
                key={section.id ?? `${section.title}-${index}`}
              >
                <div className="pillar-copy">
                  <span className="number">TP / {String(index + 1).padStart(2, "0")}</span>
                  <h3>{section.title}</h3>
                  <p>{section.subtitle}</p>
                </div>
                {image && <ImageFrame src={image} alt={section.title} />}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
