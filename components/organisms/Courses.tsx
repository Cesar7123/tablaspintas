import { ArrowIcon } from "../atoms/ArrowIcon";
import { SectionHeader } from "../molecules/SectionHeader";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { CourseCard, type CourseCardData } from "../molecules/CourseCard";
import { courses as fallbackCourses } from "../../lib/content";
import { homeCopy } from "../../lib/home-copy";
import { toCourseCard } from "../../lib/course-card";
import type { Course, HomeCoursesSection } from "../../lib/api";
import { safeContentLink } from "../../lib/utils";

export function Courses({
  courses,
  ctaTitle,
  ctaLink,
  copy,
}: {
  courses?: Course[];
  ctaTitle?: string;
  ctaLink?: string;
  copy?: HomeCoursesSection;
}) {
  const c = copy ?? homeCopy.courses;
  const catalogButtonTitle = copy?.catalog_button_title || ctaTitle || c.catalog_button_title;
  const upcoming: CourseCardData[] = courses?.length
    ? courses.slice(0, 3).map((course, index) => toCourseCard(course, index))
    : fallbackCourses;

  return (
    <section id="cursos" className="section courses">
      <SectionHeader eyebrow={c.eyebrow} description={c.description}>
        <EditorialTitle title={c.title} />
      </SectionHeader>
      <div className="course-grid">
        {upcoming.map((course, index) => (
          <CourseCard key={course.slug} course={course} index={index} />
        ))}
      </div>
      <div id="catalogo" className="catalog-cta">
        <div>
          <span className="catalog-cta-index">{c.catalog_eyebrow}</span>
          <h3>{c.catalog_title}</h3>
          <p>{c.catalog_description}</p>
        </div>
        <a
          className="button primary"
          href={safeContentLink(ctaLink, "/cursos")}
          aria-label={`${catalogButtonTitle}: ver cursos`}
        >
          {catalogButtonTitle} <ArrowIcon />
        </a>
      </div>
    </section>
  );
}
