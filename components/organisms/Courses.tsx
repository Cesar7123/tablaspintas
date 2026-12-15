import { ArrowIcon } from "../atoms/ArrowIcon";
import { SectionHeader } from "../molecules/SectionHeader";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { CourseCard } from "../molecules/CourseCard";
import { Trazo } from "../atoms/Trazo";
import { toCourseCard } from "../../lib/course-card";
import type { Course, HomeCoursesSection } from "../../lib/api";
import { safeContentLink } from "../../lib/utils";

export function Courses({
  courses = [],
  ctaTitle,
  ctaLink,
  copy,
}: {
  courses?: Course[];
  ctaTitle?: string;
  ctaLink?: string;
  copy?: HomeCoursesSection;
}) {
  const upcoming = courses.slice(0, 3).map((course, index) => toCourseCard(course, index));
  const catalogButtonTitle = copy?.catalog_button_title || ctaTitle;

  return (
    <section id="cursos" className="section courses trazo-host">
      <Trazo src="queso_1.svg" place="left-top" />
      <Trazo src="queso_2.svg" place="right-top" />
      <Trazo src="fib_b.svg" place="left-bottom" />
      <SectionHeader eyebrow={copy?.eyebrow} description={copy?.description}>
        <EditorialTitle title={copy?.title} />
      </SectionHeader>
      {upcoming.length ? (
        <div className="course-grid">
          {upcoming.map((course, index) => (
            <CourseCard key={course.slug} course={course} index={index} />
          ))}
        </div>
      ) : (
        <p className="form-status">Aún no hay cursos programados.</p>
      )}
      <div id="catalogo" className="catalog-cta">
        <div>
          <span className="catalog-cta-index">{copy?.catalog_eyebrow}</span>
          <h3>{copy?.catalog_title}</h3>
          <p>{copy?.catalog_description}</p>
        </div>
        {catalogButtonTitle && (
          <a
            className="button primary"
            href={safeContentLink(ctaLink, "/cursos")}
            aria-label={`${catalogButtonTitle}: ver cursos`}
          >
            {catalogButtonTitle} <ArrowIcon />
          </a>
        )}
      </div>
    </section>
  );
}
