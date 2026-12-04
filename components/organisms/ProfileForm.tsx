"use client";

import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Button } from "../atoms/Button";
import { ApiUser } from "@/lib/api";
import { useAuth } from "../auth/AuthContext";
import { notifyError, notifySuccess } from "@/lib/alerts";
import { PhoneLadaField } from "../molecules/PhoneLadaField";
import {
  composeMexicoPhone,
  isCompleteMexicoPhone,
  normalizeLada,
  normalizeLocalNumber,
  parseMexicoPhone,
} from "@/lib/mexico-ladas";

export function ProfileForm({ user }: { user: ApiUser }) {
  const { updateProfile } = useAuth();
  const parsedPhone = parseMexicoPhone(user.phone);

  return (
    <Formik
      enableReinitialize
      initialValues={{
        name: user.full_name,
        email: user.email,
        region: parsedPhone.regionCode,
        lada: parsedPhone.lada,
        phone: parsedPhone.number,
      }}
      validationSchema={Yup.object({
        name: Yup.string()
          .min(2, "Escribe tu nombre completo")
          .required("El nombre es obligatorio"),
        email: Yup.string().email("Usa un correo válido").required("El correo es obligatorio"),
        phone: Yup.string().test(
          "phone-10-digits",
          "La lada y el número deben sumar 10 dígitos",
          function (value) {
            const number = normalizeLocalNumber(value ?? "");
            if (!number) return true;
            const lada = normalizeLada(this.parent.lada ?? "");
            if (!lada) return true;
            return isCompleteMexicoPhone(lada, value ?? "");
          },
        ),
        region: Yup.string().when("phone", {
          is: (value: string) => normalizeLocalNumber(value ?? "").length > 0,
          then: (schema) => schema.required("Selecciona tu estado"),
        }),
      })}
      onSubmit={async (values, actions) => {
        try {
          await updateProfile({
            full_name: values.name,
            phone: composeMexicoPhone(values.lada, values.phone),
          });
          void notifySuccess("Cambios guardados correctamente.");
        } catch (error) {
          void notifyError(
            "No pudimos guardar los cambios",
            error instanceof Error ? error.message : "Intenta de nuevo.",
          );
        } finally {
          actions.setSubmitting(false);
        }
      }}
    >
      <Form className="settings-form">
        <label htmlFor="profile-name">Nombre completo</label>
        <Field id="profile-name" name="name" />
        <ErrorMessage name="name" component="span" className="field-error text-xs text-raspberry" />
        <label htmlFor="profile-email">Correo electrónico</label>
        <Field id="profile-email" name="email" type="email" disabled />
        <ErrorMessage
          name="email"
          component="span"
          className="field-error text-xs text-raspberry"
        />
        <PhoneLadaField regionName="region" ladaName="lada" numberName="phone" />
        <Button type="submit">Guardar cambios</Button>
      </Form>
    </Formik>
  );
}
