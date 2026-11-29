import type { CourseCardData } from "@/components/molecules/CourseCard";
import { images } from "@/lib/content";
import type { Course } from "@/lib/api";

const TONES = ["mustard", "leaf", "orange"];

export function toCourseCard(course: Course, index: number): CourseCardData {
  return {
    slug: course.id,
    level: course.tags?.[0] ?? "Curso en vivo",
    title: course.title,
    description: course.subtitle || course.description || "",
    time: new Date(course.date_of_transmission).toLocaleString("es-MX", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
    price: `$${Number(course.price_mxn).toLocaleString("es-MX")} MXN`,
    tone: TONES[index % TONES.length],
    image: course.thumbnail_url || images.composition,
  };
}
