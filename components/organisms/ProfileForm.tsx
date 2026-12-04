"use client";

import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Button } from "../atoms/Button";
import { ApiUser } from "@/lib/api";
import { useAuth } from "../auth/AuthContext";
import { notifyError, notifySuccess } from "@/lib/alerts";
import { PhoneField } from "../molecules/PhoneField";
import { composePhone, isValidPhoneNumber, normalizeLocalNumber, parsePhone } from "@/lib/phone";

export function ProfileForm({ user }: { user: ApiUser }) {
  const { updateProfile } = useAuth();
  const parsedPhone = parsePhone(user.phone);

  return (
    <Formik
      enableReinitialize
      initialValues={{
        name: user.full_name,
        email: user.email,
        phoneCountry: parsedPhone.country,
        phone: parsedPhone.number,
      }}
      validationSchema={Yup.object({
        name: Yup.string()
          .min(2, "Escribe tu nombre completo")
          .required("El nombre es obligatorio"),
        email: Yup.string().email("Usa un correo válido").required("El correo es obligatorio"),
        phone: Yup.string().test(
          "phone-digits",
          "El número debe tener entre 6 y 12 dígitos",
          (value) => !normalizeLocalNumber(value ?? "") || isValidPhoneNumber(value ?? ""),
        ),
      })}
      onSubmit={async (values, actions) => {
        try {
          await updateProfile({
            full_name: values.name,
            phone: composePhone(values.phoneCountry, values.phone),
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
        <PhoneField countryName="phoneCountry" numberName="phone" />
        <Button type="submit">Guardar cambios</Button>
      </Form>
    </Formik>
  );
}
