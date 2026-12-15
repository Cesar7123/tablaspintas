import type { CourseCardData } from "@/components/molecules/CourseCard";
import type { Course } from "@/lib/api";

const TONES = ["mustard", "leaf", "orange"];

function formatTransmission(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function toCourseCard(course: Course, index: number): CourseCardData {
  return {
    slug: course.id,
    level: course.tags?.[0] ?? "Curso en vivo",
    title: course.title,
    description: course.subtitle || course.description || "",
    time: formatTransmission(course.date_of_transmission),
    price: `$${Number(course.price_mxn).toLocaleString("es-MX")} MXN`,
    tone: TONES[index % TONES.length],
    image: course.thumbnail_url ?? "",
  };
}
