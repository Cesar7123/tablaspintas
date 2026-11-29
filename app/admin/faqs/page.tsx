import type { Metadata } from "next";
import { FaqsPanel } from "@/components/admin/panels/FaqsPanel";

export const metadata: Metadata = { title: "Preguntas frecuentes · Admin | Tablas Pintas" };

export default function AdminFaqsPage() {
  return <FaqsPanel />;
}
