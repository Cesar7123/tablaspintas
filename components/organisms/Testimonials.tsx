import { SectionHeader } from "../molecules/SectionHeader";
import { QuoteCard } from "../molecules/QuoteCard";
import { testimonials } from "../../lib/content";
import type { CmsSelectedComment } from "../../lib/api";

export function Testimonials({ comments }: { comments?: CmsSelectedComment[] }) {
  return (
    <section id="testimonios" className="testimonials">
      <SectionHeader eyebrow="Testimonios" dark>
        Lo que dicen nuestros
        <br />
        <em>alumnos</em>
      </SectionHeader>
      <div className="quote-grid">
        {comments?.length
          ? comments.map((item, index) => (
              <QuoteCard
                key={item.id || `${item.user_name}-${index}`}
                name={item.user_name}
                role={item.course_title ? `Curso: ${item.course_title}` : "Alumno de Tablas Pintas"}
                quote={item.comment}
                rating={item.rating}
                verified={item.is_verified_purchase}
                featured={index === 0}
              />
            ))
          : testimonials.map((item, index) => (
              <QuoteCard key={item.name} {...item} featured={index === 0} />
            ))}
      </div>
    </section>
  );
}
