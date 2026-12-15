/**
 * Literal editorial copy for the home landing sections. These are the
 * fallback/default values used when the CMS has not stored `home_sections`
 * (or a field is empty). Keeping them in one place lets the admin editor
 * pre-fill with current copy instead of emptying it, and lets the public
 * components fall back to the same text.
 */
export const homeCopy = {
  about: {
    eyebrow: "Nuestro concepto",
    title: "Tres pilares del\narte culinario",
    description:
      "Cada tabla es una obra de arte que combina selección cuidadosa, curación experta y composición visual impecable.",
  },
  testimonials: {
    eyebrow: "Testimonios",
    title: "Lo que dicen nuestros\nalumnos",
  },
  courses: {
    eyebrow: "Próximas fechas",
    title: "Cursos\nen vivo",
    description:
      "Sesiones en vivo. Certificado descargable al finalizar. Replay disponible si no puedes asistir en tiempo real.",
    catalog_eyebrow: "TP / CATÁLOGO",
    catalog_title: "Encuentra tu próxima mesa de inspiración.",
    catalog_description: "Explora todas las fechas, niveles y técnicas disponibles en la academia.",
    catalog_button_title: "Explorar catálogo",
  },
  contact: {
    eyebrow: "Contáctanos",
    title: "¿Listo para hacer tu\ntablita?",
    description:
      "Escríbenos para más información sobre nuestros cursos, catálogos personalizados o eventos especiales.",
    aside_title: "Hagamos algo\ndelicioso\njuntos.",
    email: "hola@tablaspintas.mx",
    location: "Ciudad de México · México",
  },
  footer: {
    slogan: "El arte de presentar alimentos.",
    copyright: "© 2020—2026 Tablas Pintas",
  },
} as const;

/** Copy fija de la sección de productos en la landing (no depende del CMS). */
export const productsShowcaseCopy = {
  eyebrow: "Tienda",
  title: "Nuestras\nTablas",
  description: "Tablas listas para compartir. Una selección distinta en cada visita.",
  cta: "Ver todos",
} as const;
