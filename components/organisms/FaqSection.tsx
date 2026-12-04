"use client";

import { useEffect, useState } from "react";
import { api, Faq } from "@/lib/api";

const fallbackFaqs: Faq[] = [
  {
    id: "fallback-1",
    position: 1,
    question: "¿Necesito experiencia previa?",
    answer:
      "No, el curso está diseñado para todos los niveles. La chef te guía paso a paso desde lo más básico hasta técnicas avanzadas.",
  },
  {
    id: "fallback-2",
    position: 2,
    question: "¿Qué pasa si no puedo asistir en vivo?",
    answer:
      "No te preocupes. La grabación de la sesión queda disponible para ti y tu certificado se activa igual al finalizar la clase en vivo.",
  },
  {
    id: "fallback-3",
    position: 3,
    question: "¿Cuándo recibo mi certificado?",
    answer:
      "El certificado PDF está disponible para descargar inmediatamente después de que termina la sesión en vivo, o cuando abres la grabación por primera vez.",
  },
  {
    id: "fallback-4",
    position: 4,
    question: "¿Qué materiales necesito?",
    answer:
      "Recibirás una lista de materiales sugeridos por correo antes del curso. No es obligatorio tenerlos todos; lo más importante es tu creatividad.",
  },
  {
    id: "fallback-5",
    position: 5,
    question: "¿Puedo tomar el curso desde cualquier país?",
    answer:
      "Sí, las sesiones son mediante videollamadas y aceptamos pagos internacionales. Solo verifica el huso horario de tu zona.",
  },
  {
    id: "fallback-6",
    position: 6,
    question: "¿Hay cupos limitados?",
    answer:
      "Sí, cada sesión tiene máximo 25 participantes para garantizar atención personalizada. ¡Reserva tu lugar con tiempo!",
  },
];

export function FaqSection() {
  const [faqs, setFaqs] = useState<Faq[] | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    api
      .faqs()
      .then((data) => {
        if (active) setFaqs(data.faqs);
      })
      .catch(() => {
        if (active) setFaqs(fallbackFaqs);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!faqs?.length) return null;

  const items = [...faqs].sort((a, b) => a.position - b.position);

  const toggle = (id: string) => setCollapsed((current) => ({ ...current, [id]: !current[id] }));

  return (
    <section
      aria-labelledby="faq-title"
      className="relative overflow-hidden bg-[#F4EADC] p-5 md:p-12"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute right-0 top-1/3 hidden h-1/2 w-40 text-[#E57A3A]/40 lg:block"
      >
        <svg
          viewBox="0 0 160 300"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          className="h-full w-full"
        >
          <path d="M140 10 C 90 70, 150 120, 110 180 S 40 260, 120 290" />
          <path d="M110 180 C 80 170, 60 190, 50 220" />
          <circle cx="120" cy="60" r="2.5" fill="#F0B23E" stroke="none" />
        </svg>
      </div>
      <div className="relative mx-auto max-w-4xl">
        <h2
          id="faq-title"
          className="text-left font-brand text-4xl leading-tight text-[#E57A3A] md:text-5xl"
        >
          PREGUNTAS FRECUENTES
        </h2>
        <div className="mt-8 flex flex-col gap-4">
          {items.map((faq) => {
            const open = !collapsed[faq.id];
            const panelId = `faq-panel-${faq.id}`;
            return (
              <article key={faq.id} className="rounded-xl bg-[#FBF7F0] p-6 shadow-sm">
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => toggle(faq.id)}
                    className="flex w-full items-start gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E57A3A]"
                  >
                    <svg
                      aria-hidden
                      viewBox="0 0 12 12"
                      className={`mt-2 size-3 shrink-0 fill-[#8C5A32] transition-transform duration-200 ${open ? "rotate-90" : ""}`}
                    >
                      <path d="M2 1 L10 6 L2 11 Z" />
                    </svg>
                    <span className="font-subtitle text-xl leading-snug text-[#8C5A32]">
                      {faq.question}
                    </span>
                  </button>
                </h3>
                {open && (
                  <p
                    id={panelId}
                    className="mt-3 pl-6 font-display text-lg leading-relaxed text-[#8C5A32]"
                  >
                    {faq.answer}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
