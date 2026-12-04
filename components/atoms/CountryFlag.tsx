import MX from "country-flag-icons/react/3x2/MX";
import { countryByAlpha2 } from "@/lib/countries";

export function CountryFlag({ code, className }: { code: string; className?: string }) {
  const name = countryByAlpha2(code)?.name ?? code;
  const flagProps = { role: "img", "aria-label": name, className };

  switch (code) {
    case "MX":
      return <MX {...flagProps} />;
    default:
      return null;
  }
}
