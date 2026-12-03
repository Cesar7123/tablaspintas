"use client";

import { Navigation } from "./Navigation";
import { InteriorHeader } from "./InteriorHeader";
import { Eyebrow } from "../atoms/Eyebrow";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { resolveAssetUrl, type CmsPageContent } from "../../lib/api";

const FALLBACK_TITLE = <>Aprende a crear<br /><em>algo memorable</em></>;
const FALLBACK_DESCRIPTION =
  "Explora nuestra colección de cursos en vivo y encuentra el punto de partida perfecto para tu próximo gran montaje.";

/**
 * Hero for the public courses catalog. When the CMS publishes a `courses`
 * page with a hero image, it renders that image and the chosen concept
 * variant; otherwise it keeps the current text-only interior header as a
 * fallback (eyebrow/title/subtitle still editable from the CMS).
 */
export function CatalogHero({ content }: { content?: CmsPageContent }) {
  const image = resolveAssetUrl(content?.hero_image_url);
  const eyebrow = content?.first_text || "La academia";
  const title = content?.title;
  const description = content?.subtitle;

  if (!image) {
    return (
      <InteriorHeader
        eyebrow={eyebrow}
        title={<EditorialTitle title={title} fallback={FALLBACK_TITLE} />}
        description={description || FALLBACK_DESCRIPTION}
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
            <EditorialTitle title={title} fallback={FALLBACK_TITLE} />
          </h1>
          {description && <p>{description}</p>}
        </div>
      </header>
    </>
  );
}
