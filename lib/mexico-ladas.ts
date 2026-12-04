/**
 * Datos de ladas por estado de México y helpers de composición/parseo del
 * teléfono nacional. El backend solo acepta `phone` como string (sin campo de
 * región), así que guardamos el teléfono compuesto como `+52 {lada} {numero}`.
 *
 * Formato nacional: lada (2 o 3 dígitos) + número local (7 u 8 dígitos) = 10
 * dígitos en total. Ej. "+52 612 123 4567" -> lada "612", número "1234567".
 */

export const COUNTRY_CODE = "+52";

/** ISO 3166-1 alpha-2 del país de los estados (usado para la bandera). */
export const COUNTRY_ALPHA2 = "MX";

export type MexicoRegion = {
  /** Clave usada como valor del <select> de región. */
  code: string;
  /** Nombre del estado. */
  name: string;
  /** Ladas del estado; la primera es la principal/predefinida. */
  ladas: string[];
};

export const MEXICO_REGIONS: MexicoRegion[] = [
  { code: "agu", name: "Aguascalientes", ladas: ["449"] },
  { code: "bcn", name: "Baja California", ladas: ["664", "661", "686", "646", "665"] },
  { code: "bcs", name: "Baja California Sur", ladas: ["612", "624"] },
  { code: "cam", name: "Campeche", ladas: ["981"] },
  { code: "chp", name: "Chiapas", ladas: ["961", "962", "964"] },
  { code: "chh", name: "Chihuahua", ladas: ["614", "656"] },
  { code: "cmx", name: "Ciudad de México", ladas: ["55", "56"] },
  { code: "coa", name: "Coahuila", ladas: ["844", "871", "861"] },
  { code: "col", name: "Colima", ladas: ["312", "314"] },
  { code: "dur", name: "Durango", ladas: ["618"] },
  { code: "gua", name: "Guanajuato", ladas: ["477", "461", "462"] },
  { code: "gro", name: "Guerrero", ladas: ["744", "747"] },
  { code: "hid", name: "Hidalgo", ladas: ["771", "775"] },
  { code: "jal", name: "Jalisco", ladas: ["33", "322", "317"] },
  { code: "mex", name: "Estado de México", ladas: ["722", "55", "56"] },
  { code: "mic", name: "Michoacán", ladas: ["443", "452"] },
  { code: "mor", name: "Morelos", ladas: ["777", "735"] },
  { code: "nay", name: "Nayarit", ladas: ["311", "327", "329"] },
  { code: "nle", name: "Nuevo León", ladas: ["81"] },
  { code: "oax", name: "Oaxaca", ladas: ["951", "954"] },
  { code: "pue", name: "Puebla", ladas: ["222", "221"] },
  { code: "que", name: "Querétaro", ladas: ["442"] },
  { code: "roo", name: "Quintana Roo", ladas: ["998", "984", "983", "987"] },
  { code: "slp", name: "San Luis Potosí", ladas: ["444"] },
  { code: "sin", name: "Sinaloa", ladas: ["667", "669"] },
  { code: "son", name: "Sonora", ladas: ["662", "631", "644"] },
  { code: "tab", name: "Tabasco", ladas: ["993"] },
  { code: "tam", name: "Tamaulipas", ladas: ["834", "833", "899", "867"] },
  { code: "tla", name: "Tlaxcala", ladas: ["246"] },
  { code: "ver", name: "Veracruz", ladas: ["229", "228", "272"] },
  { code: "yuc", name: "Yucatán", ladas: ["999"] },
  { code: "zac", name: "Zacatecas", ladas: ["492"] },
];

export function normalizeLada(raw: string): string {
  return (raw || "").replace(/\D/g, "");
}

export function normalizeLocalNumber(raw: string): string {
  return (raw || "").replace(/\D/g, "");
}

export function regionByCode(code: string): MexicoRegion | undefined {
  return MEXICO_REGIONS.find((region) => region.code === code);
}

export function ladaToRegion(lada: string): MexicoRegion | undefined {
  const normalized = normalizeLada(lada);
  if (!normalized) return undefined;
  return MEXICO_REGIONS.find((region) => region.ladas.includes(normalized));
}

export type ParsedMexicoPhone = {
  lada: string;
  number: string;
  regionCode: string;
};

/**
 * Parsea un teléfono compuesto (ej. "+52 612 123 4567") en lada, número local
 * y región. Si no puede asociar la lada a un estado, deja `regionCode` vacío
 * sin romper (best-effort sobre lada/número cuando suman 10 dígitos).
 */
export function parseMexicoPhone(phone?: string | null): ParsedMexicoPhone {
  const digits = (phone || "").replace(/\D/g, "");
  let national = digits;
  if (national.startsWith("52") && national.length > 10) national = national.slice(2);

  if (national.length >= 10) {
    const lada3 = national.slice(0, 3);
    const region3 = ladaToRegion(lada3);
    if (region3) return { lada: lada3, number: national.slice(3, 10), regionCode: region3.code };

    const lada2 = national.slice(0, 2);
    const region2 = ladaToRegion(lada2);
    if (region2) return { lada: lada2, number: national.slice(2, 10), regionCode: region2.code };
  }

  // Sin coincidencia: intenta conservar lada/número por longitud conocida.
  if (national.length === 10) {
    const lada = national.slice(0, 2);
    return { lada, number: national.slice(2, 10), regionCode: "" };
  }
  return { lada: "", number: "", regionCode: "" };
}

/**
 * Compone el teléfono a guardar. Devuelve "" si no hay número local o lada.
 */
export function composeMexicoPhone(lada: string, number: string): string {
  const normalizedLada = normalizeLada(lada);
  const normalizedNumber = normalizeLocalNumber(number);
  if (!normalizedNumber || !normalizedLada) return "";
  return `${COUNTRY_CODE} ${normalizedLada} ${normalizedNumber}`;
}

export function isCompleteMexicoPhone(lada: string, number: string): boolean {
  const normalizedLada = normalizeLada(lada);
  const normalizedNumber = normalizeLocalNumber(number);
  if (!normalizedLada || !normalizedNumber) return false;
  return normalizedLada.length + normalizedNumber.length === 10;
}
