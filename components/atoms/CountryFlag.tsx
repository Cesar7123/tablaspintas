import * as FlagStrings from "country-flag-icons/string/3x2";

export function CountryFlag({
  code,
  alt,
  className,
}: {
  code: string;
  alt?: string;
  className?: string;
}) {
  const svg = (FlagStrings as Record<string, string | undefined>)[code];
  if (!svg) return null;
  return (
    <img
      src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`}
      alt={alt ?? code}
      className={className}
    />
  );
}
