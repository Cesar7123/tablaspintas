import { SectionHeader } from "../molecules/SectionHeader";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { QuoteCard } from "../molecules/QuoteCard";
import { testimonials } from "../../lib/content";
import { homeCopy } from "../../lib/home-copy";
import type { CmsSelectedComment, HomeSectionCopy } from "../../lib/api";

export function Testimonials({
  comments,
  copy,
}: {
  comments?: CmsSelectedComment[];
  copy?: HomeSectionCopy;
}) {
  const t = copy ?? homeCopy.testimonials;
  return (
    <section id="testimonios" className="testimonials">
      <SectionHeader eyebrow={t.eyebrow} dark>
        <EditorialTitle title={t.title} />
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
