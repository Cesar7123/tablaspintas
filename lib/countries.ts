import { countries } from "country-data-list";

export function countryByAlpha2(code: string) {
  return countries.all.find((country) => country.alpha2 === code);
}
