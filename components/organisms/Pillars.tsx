import { ImageFrame } from "../atoms/ImageFrame";
import { SectionHeader } from "../molecules/SectionHeader";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { pillars } from "../../lib/content";
import { homeCopy } from "../../lib/home-copy";
import {
  resolveAssetUrl,
  type CmsAboutSection,
  type CmsConceptVariant,
  type HomeSectionCopy,
} from "../../lib/api";

export function Pillars({
  sections,
  variant = "default",
  copy,
}: {
  sections?: CmsAboutSection[];
  variant?: CmsConceptVariant;
  copy?: HomeSectionCopy;
}) {
  const about = copy ?? homeCopy.about;
  const items: CmsAboutSection[] = sections?.length
    ? sections
    : pillars.map((pillar) => ({
        title: pillar.title,
        subtitle: pillar.text,
        image_url: pillar.image,
      }));
  const grid = variant === "grid";

  return (
    <section id="nosotros" className="section about">
      <SectionHeader eyebrow={about.eyebrow} description={about.description}>
        <EditorialTitle title={about.title} />
      </SectionHeader>
      {grid ? (
        <div className="pillars-grid">
          {items.map((section, index) => (
            <article
              className="pillar-card"
              key={section.id ?? `${section.title}-${index}`}
            >
              <ImageFrame
                src={resolveAssetUrl(section.image_url) || pillars[index % pillars.length].image}
                alt={section.title}
              />
              <div className="pillar-card-copy">
                <span className="number">TP / {String(index + 1).padStart(2, "0")}</span>
                <h3>{section.title}</h3>
                <p>{section.subtitle}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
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
      )}
    </section>
  );
}
