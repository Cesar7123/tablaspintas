import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Allow editorial internal paths and http(s) links; reject executable schemes. */
export function safeContentLink(value?: string | null, fallback = "") {
  if (!value || value.startsWith("//")) return fallback;
  try {
    const url = new URL(value, "https://tablaspintas.local");
    return url.protocol === "http:" || url.protocol === "https:" ? value : fallback;
  } catch {
    return fallback;
  }
}
