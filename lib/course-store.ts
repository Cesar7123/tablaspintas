"use client";

import { create } from "zustand";
import { api, Course } from "@/lib/api";

type CoursesResponse = Awaited<ReturnType<typeof api.courses>>;

export type CoursesEntry = {
  courses: Course[];
  pagination?: CoursesResponse["pagination"];
  fetchedAt: number;
};

const CACHE_TTL_MS = 5 * 60 * 1000;
const inflight = new Map<string, Promise<CoursesEntry>>();
let generation = 0;

type CoursesState = {
  entries: Record<string, CoursesEntry>;
  fetchCourses: (query: string, options?: { force?: boolean }) => Promise<CoursesEntry>;
  invalidate: () => void;
};

export const useCoursesStore = create<CoursesState>()((set, get) => ({
  entries: {},

  fetchCourses: (query, options) => {
    const cached = get().entries[query];
    if (!options?.force && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      return Promise.resolve(cached);
    }

    const pending = inflight.get(query);
    if (pending && !options?.force) return pending;

    const requestGeneration = generation;
    const request = api
      .courses(query)
      .then((data) => {
        const entry: CoursesEntry = {
          courses: data.courses,
          pagination: data.pagination,
          fetchedAt: Date.now(),
        };
        if (requestGeneration === generation) {
          set((state) => ({ entries: { ...state.entries, [query]: entry } }));
        }
        return entry;
      })
      .finally(() => {
        if (inflight.get(query) === request) inflight.delete(query);
      });

    inflight.set(query, request);
    return request;
  },

  invalidate: () => {
    generation += 1;
    inflight.clear();
    set({ entries: {} });
  },
}));
