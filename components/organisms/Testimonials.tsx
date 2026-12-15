import { SectionHeader } from "../molecules/SectionHeader";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { QuoteCard } from "../molecules/QuoteCard";
import { Trazo } from "../atoms/Trazo";
import type { CmsSelectedComment, HomeSectionCopy } from "../../lib/api";

export function Testimonials({
  comments = [],
  copy,
}: {
  comments?: CmsSelectedComment[];
  copy?: HomeSectionCopy;
}) {
  if (!comments.length) return null;
  return (
    <section id="testimonios" className="testimonials trazo-host">
      <Trazo src="pretzel.svg" place="left-top" />
      <Trazo src="uvas.svg" place="right-bottom" />
      <SectionHeader eyebrow={copy?.eyebrow} dark>
        <EditorialTitle title={copy?.title} />
      </SectionHeader>
      <div className="quote-grid">
        {comments.map((item, index) => (
          <QuoteCard
            key={item.id || `${item.user_name}-${index}`}
            name={item.user_name}
            role={item.course_title ? `Curso: ${item.course_title}` : "Alumno de Tablas Pintas"}
            quote={item.comment}
            rating={item.rating}
            verified={item.is_verified_purchase}
            featured={index === 0}
          />
        ))}
      </div>
    </section>
  );
}
