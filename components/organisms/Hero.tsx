"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowIcon } from "../atoms/ArrowIcon";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { resolveAssetUrl, type CmsHeroSlide, type CmsPageContent } from "../../lib/api";
import { safeContentLink } from "../../lib/utils";

function slidesFrom(content: CmsPageContent): CmsHeroSlide[] {
  if (content.hero_slides?.length) return content.hero_slides;
  if (!content.title) return [];
  return [
    {
      title: content.title,
      hero_subtitle: content.subtitle ?? "",
      text: "",
      has_buttons: Boolean(content.cta_title),
      button1_link: content.cta_link ?? "",
      button1_title: content.cta_title ?? "",
      button2_link: "",
      button2_title: "",
      image_url: content.hero_image_url ?? "",
      video_url: "",
    },
  ];
}

export function Hero({ content }: { content: CmsPageContent }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const slides = slidesFrom(content);
  const activeSlide = slides[activeIndex] ?? slides[0];

  const image = activeSlide ? resolveAssetUrl(activeSlide.image_url) : "";
  const video = activeSlide ? resolveAssetUrl(activeSlide.video_url) : "";

  useEffect(() => {
    if (activeIndex < slides.length) return;
    setActiveIndex(0);
  }, [activeIndex, slides.length]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(media.matches);
    updatePreference();
    media.addEventListener("change", updatePreference);
    return () => media.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    const element = videoRef.current;
    if (!element || !video) return;
    if (reducedMotion) {
      element.pause();
      return;
    }
    void element.play().catch(() => undefined);
  }, [reducedMotion, video]);

  if (!activeSlide || content.is_visible === false) return null;

  const firstLink = safeContentLink(activeSlide.button1_link);
  const secondLink = safeContentLink(activeSlide.button2_link);
  const variant = content.concept_variant ?? "default";
  const landingCtaLink = safeContentLink(content.cta_link);
  const landingCtaTitle = content.cta_title?.trim();

  const isGrid = variant === "grid";
  const isEditorial = variant === "editorial";
  const backgroundImage = image ? `url("${image.replaceAll('"', "%22")}")` : undefined;

  return (
    <section
      id="inicio"
      className={`hero hero-variant-${variant}${isGrid ? " hero-grid-split" : ""}`}
      style={isGrid || !backgroundImage ? undefined : { backgroundImage }}
      aria-roledescription={slides.length > 1 ? "carrusel" : undefined}
      aria-label={slides.length > 1 ? "Contenido destacado" : undefined}
    >
      {isGrid ? (
        backgroundImage && (
          <div className="hero-grid-media" style={{ backgroundImage }} aria-hidden="true" />
        )
      ) : (
        <>
          {video && (
            <video
              ref={videoRef}
              className="hero-background-media"
              src={video}
              poster={image || undefined}
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden="true"
            />
          )}
          <div className="hero-overlay" />
        </>
      )}
      {isEditorial && content.first_text && (
        <div className="hero-editorial-top">
          <span>{content.first_text}</span>
        </div>
      )}
      <div
        key={activeSlide.id ?? activeIndex}
        className="hero-copy"
        role={slides.length > 1 ? "group" : undefined}
        aria-roledescription={slides.length > 1 ? "diapositiva" : undefined}
        aria-label={slides.length > 1 ? `${activeIndex + 1} de ${slides.length}` : undefined}
        aria-live="polite"
      >
        <h1>
          <EditorialTitle title={activeSlide.title} />
        </h1>
        {activeSlide.hero_subtitle && <p className="hero-title">{activeSlide.hero_subtitle}</p>}
        {activeSlide.text && <p className="hero-description">{activeSlide.text}</p>}
        {(activeSlide.has_buttons || (landingCtaLink && landingCtaTitle)) && (
          <div className="hero-actions">
            {firstLink && activeSlide.button1_title && (
              <a className="button primary" href={firstLink}>
                {activeSlide.button1_title} <ArrowIcon />
              </a>
            )}
            {secondLink && activeSlide.button2_title && (
              <a className="button ghost" href={secondLink}>
                {activeSlide.button2_title}
              </a>
            )}
            {!firstLink && !secondLink && landingCtaLink && landingCtaTitle && (
              <a className="button primary" href={landingCtaLink}>
                {landingCtaTitle} <ArrowIcon />
              </a>
            )}
          </div>
        )}
      </div>
      {isEditorial && (
        <div className="hero-editorial-footer">
          <span>Desliza para descubrir ↓</span>
        </div>
      )}
      {slides.length > 1 && (
        <div className="hero-pagination" aria-label="Elegir diapositiva">
          <button
            type="button"
            className="hero-page-arrow"
            onClick={() =>
              setActiveIndex((current) => (current - 1 + slides.length) % slides.length)
            }
            aria-label="Diapositiva anterior"
          >
            ←
          </button>
          <div className="hero-page-dots">
            {slides.map((slide, index) => (
              <button
                key={slide.id ?? index}
                type="button"
                className={index === activeIndex ? "active" : ""}
                onClick={() => setActiveIndex(index)}
                aria-label={`Mostrar diapositiva ${index + 1}: ${slide.title || "Sin título"}`}
                aria-current={index === activeIndex ? "true" : undefined}
              />
            ))}
          </div>
          <button
            type="button"
            className="hero-page-arrow"
            onClick={() => setActiveIndex((current) => (current + 1) % slides.length)}
            aria-label="Diapositiva siguiente"
          >
            →
          </button>
        </div>
      )}
    </section>
  );
}
