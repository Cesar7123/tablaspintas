import { countries } from "country-data-list";
import * as FlagStrings from "country-flag-icons/string/3x2";

export const DEFAULT_PHONE_COUNTRY = "MX";

const PRIORITY_COUNTRIES = [DEFAULT_PHONE_COUNTRY, "US"];

export type PhoneCountry = {
  /** ISO 3166-1 alpha-2, clave del select y de la bandera. */
  alpha2: string;
  name: string;
  /** Código de marcación con signo, ej. "+52". */
  dialCode: string;
};

function rank(alpha2: string) {
  const index = PRIORITY_COUNTRIES.indexOf(alpha2);
  return index === -1 ? PRIORITY_COUNTRIES.length : index;
}

export const PHONE_COUNTRIES: PhoneCountry[] = countries.all
  .filter(
    (country) =>
      country.status === "assigned" &&
      (country.countryCallingCodes?.length ?? 0) > 0 &&
      country.alpha2 in FlagStrings,
  )
  .map((country) => ({
    alpha2: country.alpha2,
    name: country.name,
    dialCode: `+${country.countryCallingCodes![0].replace(/\D/g, "")}`,
  }))
  .sort((a, b) => rank(a.alpha2) - rank(b.alpha2) || a.name.localeCompare(b.name, "es"));

const PHONE_COUNTRIES_BY_DIAL_LENGTH = [...PHONE_COUNTRIES].sort(
  (a, b) => b.dialCode.length - a.dialCode.length,
);

export function normalizeLocalNumber(raw: string): string {
  return (raw || "").replace(/\D/g, "");
}

export function isValidPhoneNumber(number: string): boolean {
  const length = normalizeLocalNumber(number).length;
  return length >= 6 && length <= 12;
}

/**
 * Separa un teléfono guardado ("+523333687648") en país y número local.
 * Sin "+" inicial se asume el país por defecto.
 */
export function parsePhone(phone?: string | null): { country: string; number: string } {
  const trimmed = (phone || "").trim();
  if (!trimmed.startsWith("+")) {
    return { country: DEFAULT_PHONE_COUNTRY, number: normalizeLocalNumber(trimmed) };
  }

  const digits = normalizeLocalNumber(trimmed);
  const match = PHONE_COUNTRIES_BY_DIAL_LENGTH.find((country) =>
    digits.startsWith(country.dialCode.slice(1)),
  );
  if (!match) return { country: DEFAULT_PHONE_COUNTRY, number: digits };

  return { country: match.alpha2, number: digits.slice(match.dialCode.length - 1) };
}

/** Compone el teléfono a guardar, ej. "+523333687648". Devuelve "" sin número. */
export function composePhone(alpha2: string, number: string): string {
  const local = normalizeLocalNumber(number);
  const country = PHONE_COUNTRIES.find((entry) => entry.alpha2 === alpha2);
  if (!local || !country) return "";
  return `${country.dialCode}${local}`;
}
