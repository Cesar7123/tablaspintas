import { Award, BookOpen, MessageCircle, RotateCcw, Video, type LucideIcon } from "lucide-react";

const items: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Video,
    title: "Sesión en Vivo",
    description: "Clase interactiva de 3 horas con práctica guiada por la chef.",
  },
  {
    icon: Award,
    title: "Certificado Digital",
    description: "Descarga tu certificado de Diseñador de Tablas al finalizar la sesión.",
  },
  {
    icon: RotateCcw,
    title: "Acceso a la Grabación",
    description: "Si no pudiste asistir en vivo, la grabación queda disponible para ti.",
  },
  {
    icon: BookOpen,
    title: "Material de Apoyo PDF",
    description: "Guía descargable con técnicas, recetas y proveedores recomendados.",
  },
  {
    icon: MessageCircle,
    title: "Comunidad Privada",
    description: "Acceso al grupo exclusivo de alumnos para compartir tus creaciones.",
  },
];

export function CourseIncludesSection() {
  return (
    <section className="bg-[#F4EADC] p-5 md:p-12">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-left font-brand text-4xl leading-tight text-[#7BA45B] md:text-5xl">
          QUÉ INCLUYE
        </h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {items.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="flex flex-col rounded-xl bg-[#FBF7F0] p-6 text-left shadow-sm"
            >
              <span className="flex size-14 items-center justify-center rounded-lg bg-[#F0B23E]">
                <Icon aria-hidden strokeWidth={1.5} className="size-7 text-[#8C5A32]" />
              </span>
              <h3 className="mt-5 font-subtitle text-xl leading-snug text-[#8C5A32]">{title}</h3>
              <p className="mt-2 font-display text-base leading-relaxed text-[#8C5A32]">
                {description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
