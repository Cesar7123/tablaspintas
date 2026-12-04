"use client";

import { ErrorMessage, useField, useFormikContext } from "formik";
import { MEXICO_REGIONS, regionByCode } from "@/lib/mexico-ladas";

type PhoneLadaFieldProps = {
  /** Nombre del campo Formik para la región (estado). */
  regionName: string;
  /** Nombre del campo Formik para la lada. */
  ladaName: string;
  /** Nombre del campo Formik para el número local (7 u 8 dígitos). */
  numberName: string;
  regionLabel?: string;
  ladaLabel?: string;
  numberLabel?: string;
  numberPlaceholder?: string;
};

export function PhoneLadaField({
  regionName,
  ladaName,
  numberName,
  regionLabel = "Estado",
  ladaLabel = "Lada",
  numberLabel = "Teléfono",
  numberPlaceholder = "1234 5678",
}: PhoneLadaFieldProps) {
  const { setFieldValue } = useFormikContext<Record<string, unknown>>();
  const [regionField, regionMeta] = useField<string>(regionName);
  const [ladaField] = useField<string>(ladaName);
  const [numberField, numberMeta] = useField<string>(numberName);

  const regionId = `${regionName}-id`;
  const ladaId = `${ladaName}-id`;
  const numberId = `${numberName}-id`;
  const regionErrorId = `${regionName}-error`;
  const numberErrorId = `${numberName}-error`;

  const region = regionByCode(regionField.value ?? "");
  const currentLada = ladaField.value ?? "";
  const ladaOptions = Array.from(
    new Set([...(region?.ladas ?? []), ...(currentLada ? [currentLada] : [])]),
  );
  const numberMaxLength = currentLada ? 10 - currentLada.length : 8;

  function handleRegionChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const code = event.target.value;
    setFieldValue(regionName, code);
    const next = regionByCode(code);
    setFieldValue(ladaName, next ? next.ladas[0] : "");
  }

  function handleNumberChange(event: React.ChangeEvent<HTMLInputElement>) {
    setFieldValue(numberName, event.target.value.replace(/\D/g, ""));
  }

  return (
    <div className="phone-lada">
      <label htmlFor={regionId}>{regionLabel}</label>
      <select
        id={regionId}
        name={regionName}
        value={regionField.value ?? ""}
        onChange={handleRegionChange}
        onBlur={regionField.onBlur}
        aria-invalid={Boolean(regionMeta.error)}
        aria-describedby={regionMeta.error ? regionErrorId : undefined}
      >
        <option value="">Selecciona tu estado</option>
        {MEXICO_REGIONS.map((entry) => (
          <option key={entry.code} value={entry.code}>
            {entry.name}
          </option>
        ))}
      </select>
      <ErrorMessage
        name={regionName}
        component="span"
        id={regionErrorId}
        className="field-error text-xs text-raspberry"
      />

      <div className="phone-lada-row">
        <div className="phone-lada-field">
          <label htmlFor={ladaId}>{ladaLabel}</label>
          <select
            id={ladaId}
            name={ladaName}
            value={currentLada}
            onChange={ladaField.onChange}
            onBlur={ladaField.onBlur}
          >
            {ladaOptions.length === 0 && <option value="">—</option>}
            {ladaOptions.map((lada) => (
              <option key={lada} value={lada}>
                {lada}
              </option>
            ))}
          </select>
        </div>
        <div className="phone-lada-field">
          <label htmlFor={numberId}>{numberLabel}</label>
          <input
            id={numberId}
            name={numberName}
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder={numberPlaceholder}
            value={numberField.value ?? ""}
            onChange={handleNumberChange}
            onBlur={numberField.onBlur}
            maxLength={numberMaxLength}
            aria-invalid={Boolean(numberMeta.error)}
            aria-describedby={numberMeta.error ? numberErrorId : undefined}
          />
        </div>
      </div>
      <ErrorMessage
        name={numberName}
        component="span"
        id={numberErrorId}
        className="field-error text-xs text-raspberry"
      />
    </div>
  );
}
