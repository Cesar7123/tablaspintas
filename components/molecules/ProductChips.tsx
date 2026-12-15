export function ProductChips({
  ingredients,
  max,
  className,
}: {
  ingredients: string[];
  /** Cuántos mostrar antes de "+N". Sin límite si se omite. */
  max?: number;
  className?: string;
}) {
  if (!ingredients.length) return null;
  const visible = max ? ingredients.slice(0, max) : ingredients;
  const hidden = ingredients.length - visible.length;

  return (
    <ul className={`product-chips${className ? ` ${className}` : ""}`} aria-label="Ingredientes">
      {visible.map((ingredient, index) => (
        <li key={`${ingredient}-${index}`}>{ingredient}</li>
      ))}
      {hidden > 0 && <li className="product-chip-more">+{hidden}</li>}
    </ul>
  );
}
