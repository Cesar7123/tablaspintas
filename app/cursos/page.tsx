"use client";

import { useEffect, useMemo, useState } from "react";
import { InteriorHeader } from "@/components/organisms/InteriorHeader";
import { CourseCard } from "@/components/molecules/CourseCard";
import { useCoursesStore } from "@/lib/course-store";
import { toCourseCard } from "@/lib/course-card";
import { notifyError } from "@/lib/alerts";

export default function CoursesCatalogPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [error, setError] = useState("");
  const fetchCourses = useCoursesStore((state) => state.fetchCourses);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const query = useMemo(() => {
    const params = new URLSearchParams({ limit: "24", sort });
    if (debouncedSearch) params.set("search", debouncedSearch);
    return params.toString();
  }, [debouncedSearch, sort]);

  const entry = useCoursesStore((state) => state.entries[query]);
  const courses = useMemo(() => entry?.courses ?? [], [entry]);
  const loading = !entry && !error;

  useEffect(() => {
    let active = true;
    setError("");
    fetchCourses(query).catch((err: unknown) => {
      if (!active) return;
      const message = err instanceof Error ? err.message : "No se pudieron cargar los cursos.";
      setError(message);
      void notifyError("No se pudieron cargar los cursos", message);
    });
    return () => {
      active = false;
    };
  }, [query, fetchCourses]);

  return (
    <>
      <InteriorHeader
        eyebrow="La academia"
        title={
          <>
            Aprende a crear
            <br />
            <em>algo memorable</em>
          </>
        }
        description="Explora nuestra colección de cursos en vivo y encuentra el punto de partida perfecto para tu próximo gran montaje."
      />
      <main className="catalog-page">
        <div className="catalog-toolbar">
          <label className="sr-only" htmlFor="course-search">
            Buscar cursos
          </label>
          <input
            id="course-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar cursos..."
          />
          <span>{loading ? "Cargando cursos..." : `${courses.length} cursos disponibles`}</span>
          <label className="sr-only" htmlFor="course-sort">
            Ordenar
          </label>
          <select id="course-sort" value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="newest">Más recientes</option>
            <option value="oldest">Más antiguos</option>
            <option value="price_asc">Precio menor</option>
            <option value="price_desc">Precio mayor</option>
          </select>
        </div>
        {!loading && !error && !courses.length && (
          <p className="form-status">No encontramos cursos con esos filtros.</p>
        )}
        <div className="catalog-grid">
          {courses.map((course, index) => (
            <CourseCard key={course.id} course={toCourseCard(course, index)} index={index} />
          ))}
        </div>
      </main>
    </>
  );
}
