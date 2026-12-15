"use client";

import { Navigation } from "./Navigation";
import { InteriorHeader } from "./InteriorHeader";
import { Eyebrow } from "../atoms/Eyebrow";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { CatalogHeaderSkeleton } from "../molecules/LoadingSkeletons";
import { resolveAssetUrl, type CmsPageContent } from "../../lib/api";

/**
 * Shared hero for the public catalogs. `undefined` = CMS still loading (skeleton),
 * `null` = CMS unavailable (navigation only). When the CMS page publishes a hero
 * image it renders that image with the chosen concept variant; otherwise it renders
 * the text-only interior header. Only CMS values are shown, never literal copy.
 */
export function CatalogHero({ content }: { content?: CmsPageContent | null }) {
  if (content === undefined) {
    return (
      <>
        <Navigation solid />
        <CatalogHeaderSkeleton />
      </>
    );
  }

  if (content === null) return <Navigation solid />;

  const image = resolveAssetUrl(content.hero_image_url);
  const eyebrow = content.first_text;
  const title = content.title;
  const description = content.subtitle;

  if (!image) {
    return (
      <InteriorHeader
        eyebrow={eyebrow}
        title={title ? <EditorialTitle title={title} /> : undefined}
        description={description}
      />
    );
  }

  const variant = content.concept_variant ?? "default";
  const backgroundImage = `url("${image.replaceAll('"', "%22")}")`;

  return (
    <>
      <Navigation solid />
      <header className={`catalog-hero catalog-hero-${variant}`} style={{ backgroundImage }}>
        <div className="catalog-hero-overlay" />
        <div className="catalog-hero-copy">
          {eyebrow && <Eyebrow tone="gold">{eyebrow}</Eyebrow>}
          {title && (
            <h1>
              <EditorialTitle title={title} />
            </h1>
          )}
          {description && <p>{description}</p>}
        </div>
      </header>
    </>
  );
}
