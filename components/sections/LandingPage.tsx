"use client";

import { useEffect, useState } from "react";
import { InteriorHeader } from "../organisms/InteriorHeader";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { Pillars } from "../organisms/Pillars";
import { Courses } from "../organisms/Courses";
import { ProductsShowcase } from "../organisms/ProductsShowcase";
import { Testimonials } from "../organisms/Testimonials";
import { Contact } from "../organisms/Contact";
import { ComingSoon } from "../organisms/ComingSoon";
import { Footer } from "../organisms/Footer";
import { Reveal } from "../atoms/Reveal";
import { api } from "@/lib/api";
import type { HomeLandingData } from "@/lib/home-landing";

const FALLBACK_MARQUEE = ["Composición visual", "Cursos en vivo", "Certificados"];

export function LandingPage() {
  const [landing, setLanding] = useState<HomeLandingData | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .homeLanding()
      .then((data) => {
        if (!cancelled) setLanding(data);
      })
      .catch(() => {
        // Static editorial content remains usable when the public CMS is unavailable.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const marquee = landing?.marquee.length ? landing.marquee : FALLBACK_MARQUEE;
  const homeSections = landing?.content.home_sections;
  const eyebrow = landing?.content.first_text?.trim() || "Tablas Pintas presenta";
  const title = landing?.content.title?.trim() ? landing.content.title : "Tablas\nPintas";
  const description = landing?.content.subtitle?.trim() || "El arte de presentar alimentos";

  if (landing?.content.is_visible === false) return <ComingSoon />;

  return (
    <>
      <InteriorHeader
        eyebrow={eyebrow}
        title={<EditorialTitle title={title} />}
        description={description}
      />
      <div className="marquee" aria-label="Especialidades">
        {marquee.map((item, index) => (
          <span className="marquee-item" key={`${item}-${index}`}>
            {index > 0 && <b aria-hidden="true" />}
            <span>{item}</span>
          </span>
        ))}
      </div>
      <main id="contenido">
        <Reveal>
          <Pillars
            sections={landing?.content.about_sections}
            variant={landing?.content.concept_variant ?? "default"}
            copy={homeSections?.about}
          />
        </Reveal>
        <Reveal>
          <Testimonials
            comments={landing?.content.selected_comments}
            copy={homeSections?.testimonials}
          />
        </Reveal>
        <Reveal>
          <Courses
            courses={landing?.courses}
            ctaTitle={landing?.content.cta_title}
            ctaLink={landing?.content.cta_link}
            copy={homeSections?.courses}
          />
        </Reveal>
        <Reveal>
          <ProductsShowcase />
        </Reveal>
        <Reveal>
          <Contact copy={homeSections?.contact} />
        </Reveal>
      </main>
      <Footer copy={homeSections?.footer} />
    </>
  );
}
