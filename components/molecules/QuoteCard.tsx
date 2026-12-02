import { Star } from "lucide-react";

export function QuoteCard({
  name,
  role,
  quote,
  rating,
  verified = false,
  featured = false,
}: {
  name: string;
  role: string;
  quote: string;
  rating?: number;
  verified?: boolean;
  featured?: boolean;
}) {
  const normalizedRating = rating ? Math.max(0, Math.min(5, Math.round(rating))) : undefined;

  return (
    <blockquote className={`quote-card ${featured ? "featured" : ""}`}>
      <span className="quote-mark" aria-hidden="true">
        “
      </span>
      {normalizedRating !== undefined && (
        <span className="quote-rating" role="img" aria-label={`${normalizedRating} de 5 estrellas`}>
          {Array.from({ length: 5 }, (_, index) => (
            <Star key={index} aria-hidden="true" fill={index < normalizedRating ? "currentColor" : "none"} />
          ))}
        </span>
      )}
      <p>{quote}</p>
      <footer>
        <strong>{name}</strong>
        <span>{role}</span>
        {verified && <small>Compra verificada</small>}
      </footer>
    </blockquote>
  );
}
