"use client";

import { Navigation } from "./Navigation";
import { InteriorHeader } from "./InteriorHeader";
import { Eyebrow } from "../atoms/Eyebrow";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { resolveAssetUrl, type CmsPageContent } from "../../lib/api";

const FALLBACK_TITLE = (
  <>
    Aprende a crear
    <br />
    <em>algo memorable</em>
  </>
);
const FALLBACK_DESCRIPTION =
  "Explora nuestra colección de cursos en vivo y encuentra el punto de partida perfecto para tu próximo gran montaje.";

type CatalogHeroProps = {
  content?: CmsPageContent;
  /** Copy used when the CMS page has no value for that field. */
  eyebrowFallback?: string;
  titleFallback?: React.ReactNode;
  descriptionFallback?: string;
};

/**
 * Shared hero for the public catalogs. When the CMS page publishes a hero
 * image it renders that image with the chosen concept variant; otherwise it
 * keeps the text-only interior header as a fallback (eyebrow/title/subtitle
 * still editable from the CMS). The courses catalog uses the defaults; the
 * products catalog only overrides the fallback copy.
 */
export function CatalogHero({
  content,
  eyebrowFallback = "La academia",
  titleFallback = FALLBACK_TITLE,
  descriptionFallback = FALLBACK_DESCRIPTION,
}: CatalogHeroProps) {
  const image = resolveAssetUrl(content?.hero_image_url);
  const eyebrow = content?.first_text || eyebrowFallback;
  const title = content?.title;
  const description = content?.subtitle;

  if (!image) {
    return (
      <InteriorHeader
        eyebrow={eyebrow}
        title={<EditorialTitle title={title} fallback={titleFallback} />}
        description={description || descriptionFallback}
      />
    );
  }

  const variant = content?.concept_variant ?? "default";
  const backgroundImage = `url("${image.replaceAll('"', "%22")}")`;

  return (
    <>
      <Navigation solid />
      <header className={`catalog-hero catalog-hero-${variant}`} style={{ backgroundImage }}>
        <div className="catalog-hero-overlay" />
        <div className="catalog-hero-copy">
          <Eyebrow tone="gold">{eyebrow}</Eyebrow>
          <h1>
            <EditorialTitle title={title} fallback={titleFallback} />
          </h1>
          {description && <p>{description}</p>}
        </div>
      </header>
    </>
  );
}
