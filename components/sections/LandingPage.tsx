"use client";

import { useEffect, useState } from "react";
import { Navigation } from "../organisms/Navigation";
import { Hero } from "../organisms/Hero";
import { Pillars } from "../organisms/Pillars";
import { Courses } from "../organisms/Courses";
import { ProductsShowcase } from "../organisms/ProductsShowcase";
import { Testimonials } from "../organisms/Testimonials";
import { Contact } from "../organisms/Contact";
import { ComingSoon } from "../organisms/ComingSoon";
import { Footer } from "../organisms/Footer";
import { Reveal } from "../atoms/Reveal";
import { HeroSkeleton, SectionSkeleton } from "../molecules/LoadingSkeletons";
import { api } from "@/lib/api";
import type { HomeLandingData } from "@/lib/home-landing";

export function LandingPage() {
  const [landing, setLanding] = useState<HomeLandingData | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    api
      .homeLanding()
      .then((data) => {
        if (!cancelled) setLanding(data);
      })
      .catch(() => {
        if (!cancelled) setLanding(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (landing === undefined) {
    return (
      <div aria-busy="true">
        <Navigation />
        <HeroSkeleton />
        <main id="contenido">
          <SectionSkeleton />
          <SectionSkeleton />
          <SectionSkeleton />
        </main>
      </div>
    );
  }

  if (landing === null) {
    return (
      <>
        <Navigation />
        <main id="contenido" className="product-state" role="alert">
          <p>No pudimos cargar el contenido en este momento.</p>
        </main>
      </>
    );
  }

  const { content, courses, marquee } = landing;
  const homeSections = content.home_sections;

  if (content.is_visible === false) return <ComingSoon />;

  return (
    <>
      <Navigation />
      <Hero content={content} />
      {marquee.length > 0 && (
        <div className="marquee" aria-label="Especialidades">
          {marquee.map((item, index) => (
            <span className="marquee-item" key={`${item}-${index}`}>
              {index > 0 && <b aria-hidden="true" />}
              <span>{item}</span>
            </span>
          ))}
        </div>
      )}
      <main id="contenido">
        <Reveal>
          <Pillars
            sections={content.about_sections}
            variant={content.concept_variant}
            copy={homeSections?.about}
          />
        </Reveal>
        <Reveal>
          <Testimonials comments={content.selected_comments} copy={homeSections?.testimonials} />
        </Reveal>
        <Reveal>
          <Courses
            courses={courses}
            ctaTitle={content.cta_title}
            ctaLink={content.cta_link}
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
