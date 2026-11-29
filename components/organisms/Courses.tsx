"use client";

import { useEffect, useMemo } from "react";
import { SectionHeader } from "../molecules/SectionHeader";
import { CourseCard, CourseCardData } from "../molecules/CourseCard";
import { courses as fallbackCourses } from "../../lib/content";
import { toCourseCard } from "../../lib/course-card";
import { Course } from "../../lib/api";
import { useCoursesStore } from "../../lib/course-store";

const startOfToday = new Date();
startOfToday.setHours(0, 0, 0, 0);
const LANDING_QUERY = `limit=12&sort=date&from=${encodeURIComponent(startOfToday.toISOString())}`;
const FEATURED_COUNT = 3;
const UPCOMING_POOL = 6;

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function pickUpcoming(courses: Course[]): CourseCardData[] {
  const now = Date.now();
  const upcoming = courses
    .filter((course) => new Date(course.date_of_transmission).getTime() >= now)
    .sort((a, b) => new Date(a.date_of_transmission).getTime() - new Date(b.date_of_transmission).getTime())
    .slice(0, UPCOMING_POOL);
  return shuffle(upcoming)
    .slice(0, FEATURED_COUNT)
    .map((course, index) => toCourseCard(course, index));
}

export function Courses() {
  const entry = useCoursesStore((state) => state.entries[LANDING_QUERY]);
  const fetchCourses = useCoursesStore((state) => state.fetchCourses);

  useEffect(() => {
    fetchCourses(LANDING_QUERY).catch(() => undefined);
  }, [fetchCourses]);

  const featured = useMemo(() => {
    if (!entry) return null;
    const picked = pickUpcoming(entry.courses);
    return picked.length ? picked : null;
  }, [entry]);

  const cards = featured ?? fallbackCourses;

  return (
    <section id="cursos" className="section courses">
      <SectionHeader
        eyebrow="Aprende con nosotros"
        description="Sesiones en vivo por Zoom. Certificado descargable al finalizar. Replay disponible si no puedes asistir en tiempo real."
      >
        Cursos <em>en vivo</em>
      </SectionHeader>
      <div className="course-grid">
        {cards.map((course, index) => (
          <CourseCard key={course.slug} course={course} index={index} />
        ))}
      </div>
    </section>
  );
}
