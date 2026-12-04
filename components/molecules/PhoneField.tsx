"use client";

import { ErrorMessage, useField, useFormikContext } from "formik";
import { CountryFlag } from "../atoms/CountryFlag";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { PHONE_COUNTRIES } from "@/lib/phone";

type PhoneFieldProps = {
  /** Nombre del campo Formik para el país (alpha-2). */
  countryName: string;
  /** Nombre del campo Formik para el número local. */
  numberName: string;
  numberLabel?: string;
  numberPlaceholder?: string;
};

export function PhoneField({
  countryName,
  numberName,
  numberLabel = "Teléfono",
  numberPlaceholder = "3333 687648",
}: PhoneFieldProps) {
  const { setFieldValue } = useFormikContext<Record<string, unknown>>();
  const [countryField] = useField<string>(countryName);
  const [numberField, numberMeta] = useField<string>(numberName);

  const countryId = `${countryName}-id`;
  const numberId = `${numberName}-id`;
  const numberErrorId = `${numberName}-error`;
  const selected = PHONE_COUNTRIES.find((entry) => entry.alpha2 === countryField.value);

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={numberId}>{numberLabel}</label>
      <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3">
        <Select
          name={countryName}
          value={countryField.value ?? ""}
          onValueChange={(value) => setFieldValue(countryName, value)}
        >
          <SelectTrigger id={countryId} aria-label="Código de país">
            {selected && (
              <span
                className="flex items-center gap-2"
                style={{ display: "flex", flexDirection: "row" }}
              >
                <CountryFlag
                  code={selected.alpha2}
                  alt={selected.name}
                  className="h-4 w-6 shrink-0 rounded-[2px] object-cover shadow-sm"
                />
                <span>{selected.dialCode}</span>
              </span>
            )}
          </SelectTrigger>
          <SelectContent>
            {PHONE_COUNTRIES.map((entry) => (
              <SelectItem key={entry.alpha2} value={entry.alpha2}>
                <span className="flex items-center gap-2">
                  <CountryFlag
                    code={entry.alpha2}
                    alt={entry.name}
                    className="h-4 w-6 shrink-0 rounded-[2px] object-cover shadow-sm"
                  />
                  <span className="font-medium">{entry.dialCode}</span>
                  <span className="truncate text-muted-foreground">{entry.name}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          id={numberId}
          name={numberName}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder={numberPlaceholder}
          value={numberField.value ?? ""}
          onChange={(event) => setFieldValue(numberName, event.target.value.replace(/\D/g, ""))}
          onBlur={numberField.onBlur}
          maxLength={12}
          aria-invalid={Boolean(numberMeta.error)}
          aria-describedby={numberMeta.error ? numberErrorId : undefined}
        />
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
