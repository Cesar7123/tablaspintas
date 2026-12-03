"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowIcon } from "../atoms/ArrowIcon";
import { Eyebrow } from "../atoms/Eyebrow";
import { images } from "../../lib/content";
import { resolveAssetUrl, type CmsHeroSlide, type CmsPageContent } from "../../lib/api";
import { safeContentLink } from "../../lib/utils";

const FALLBACK_DESCRIPTION =
  "Transformamos ingredientes simples en obras maestras comestibles. Aprende a crear tablas de frutas, quesos y embutidos que deleitan la vista y el paladar.";

function HeroTitle({ title }: { title: string }) {
  const lines = title.split("\n").filter((line) => line.trim());
  return (
    <h1>
      {(lines.length ? lines : ["Tablas", "Pintas"]).map((line, index, all) =>
        index === all.length - 1 && all.length > 1 ? (
          <em key={line}>{line}</em>
        ) : (
          <span key={line}>{line}</span>
        ),
      )}
    </h1>
  );
}

export function Hero({ content }: { content?: CmsPageContent }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const slides: CmsHeroSlide[] = content?.hero_slides?.length
    ? content.hero_slides
    : [
        {
          title: content?.title || "Tablas\nPintas",
          hero_subtitle: content?.subtitle || "El arte de presentar alimentos",
          text: FALLBACK_DESCRIPTION,
          has_buttons: true,
          button1_link: content?.cta_link || "/cursos",
          button1_title: content?.cta_title || "Ver cursos",
          image_url: content?.hero_image_url || images.hero,
        },
      ];
  const activeSlide = slides[activeIndex] ?? slides[0];
  const image = resolveAssetUrl(activeSlide.image_url) || images.hero;
  const video = resolveAssetUrl(activeSlide.video_url);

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

  const firstLink = safeContentLink(activeSlide.button1_link);
  const secondLink = safeContentLink(activeSlide.button2_link);
  const variant = content?.concept_variant ?? "default";
  const landingCtaLink = safeContentLink(content?.cta_link);
  const landingCtaTitle = content?.cta_title?.trim();

  if (content?.is_visible === false) return null;

  const isGrid = variant === "grid";
  const isEditorial = variant === "editorial";
  const backgroundImage = `url("${image.replaceAll('"', "%22")}")`;

  return (
    <section
      id="inicio"
      className={`hero hero-variant-${variant}${isGrid ? " hero-grid-split" : ""}`}
      style={isGrid ? undefined : { backgroundImage }}
      aria-roledescription={slides.length > 1 ? "carrusel" : undefined}
      aria-label={slides.length > 1 ? "Contenido destacado" : undefined}
    >
      {isGrid ? (
        <div className="hero-grid-media" style={{ backgroundImage }} aria-hidden="true" />
      ) : (
        <>
          {video && (
            <video
              ref={videoRef}
              className="hero-background-media"
              src={video}
              poster={image}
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
      {!isGrid && <span className="side-label left">EST. 2020</span>}
      {!isGrid && <span className="side-label right">GUADALAJARA, JALISCO, MÉXICO</span>}
      {isEditorial && (
        <div className="hero-editorial-top">
          <span>{content?.first_text || "Tablas Pintas presenta"}</span>
          <span>Vol. 01 · Guadalajara, Jalisco</span>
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
        <Eyebrow tone="gold">{content?.first_text || "Arte • Sabor • Presentación"}</Eyebrow>
        <HeroTitle title={activeSlide.title || "Tablas\nPintas"} />
        {activeSlide.hero_subtitle && <p className="hero-title">{activeSlide.hero_subtitle}</p>}
        <p className="hero-description">{activeSlide.text || FALLBACK_DESCRIPTION}</p>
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
          <span>Arte / Sabor / Presentación</span>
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
