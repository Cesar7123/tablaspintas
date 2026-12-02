import { ArrowIcon } from "../atoms/ArrowIcon";
import { SectionHeader } from "../molecules/SectionHeader";
import { CourseCard, type CourseCardData } from "../molecules/CourseCard";
import { courses as fallbackCourses } from "../../lib/content";
import { toCourseCard } from "../../lib/course-card";
import type { Course } from "../../lib/api";
import { safeContentLink } from "../../lib/utils";

export function Courses({
  courses,
  ctaTitle,
  ctaLink,
}: {
  courses?: Course[];
  ctaTitle?: string;
  ctaLink?: string;
}) {
  const upcoming: CourseCardData[] = courses?.length
    ? courses.slice(0, 3).map((course, index) => toCourseCard(course, index))
    : fallbackCourses;

  return (
    <section id="cursos" className="section courses">
      <SectionHeader
        eyebrow="Próximas fechas"
        description="Sesiones en vivo por Zoom. Certificado descargable al finalizar. Replay disponible si no puedes asistir en tiempo real."
      >
        Cursos <em>en vivo</em>
      </SectionHeader>
      <div className="course-grid">
        {upcoming.map((course, index) => (
          <CourseCard key={course.slug} course={course} index={index} />
        ))}
      </div>
      <div id="catalogo" className="catalog-cta">
        <div>
          <span className="catalog-cta-index">TP / CATÁLOGO</span>
          <h3>Encuentra tu próxima mesa de inspiración.</h3>
          <p>Explora todas las fechas, niveles y técnicas disponibles en la academia.</p>
        </div>
        <a
          className="button primary"
          href={safeContentLink(ctaLink, "/cursos")}
          aria-label={`${ctaTitle || "Explorar catálogo"}: ver cursos`}
        >
          {ctaTitle || "Explorar catálogo"} <ArrowIcon />
        </a>
      </div>
    </section>
  );
}
