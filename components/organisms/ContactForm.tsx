"use client";

import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Button } from "../atoms/Button";
import { api } from "@/lib/api";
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

export function ContactForm() {
  const { user } = useAuth();
  const parsedPhone = parseMexicoPhone(user?.phone);

  return (
    <Formik
      enableReinitialize
      initialValues={{
        name: user?.full_name ?? "",
        email: user?.email ?? "",
        region: parsedPhone.regionCode,
        lada: parsedPhone.lada,
        phone: parsedPhone.number,
        subject: "",
        message: "",
      }}
      validationSchema={Yup.object({
        name: Yup.string()
          .min(2, "Escribe tu nombre completo")
          .required("Tu nombre es obligatorio"),
        email: Yup.string().email("Usa un correo válido").required("Tu correo es obligatorio"),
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
        message: Yup.string()
          .min(10, "Cuéntanos un poco más")
          .required("El mensaje es obligatorio"),
      })}
      onSubmit={async (values, actions) => {
        try {
          await api.contact({
            name: values.name,
            email: values.email,
            phone: composeMexicoPhone(values.lada, values.phone),
            subject: values.subject,
            message: values.message,
          });
          actions.resetForm();
          void notifySuccess("Mensaje enviado", "Gracias. Te escribiremos muy pronto.");
        } catch (error) {
          void notifyError(
            "No pudimos enviar tu mensaje",
            error instanceof Error ? error.message : "Intenta de nuevo.",
          );
        } finally {
          actions.setSubmitting(false);
        }
      }}
    >
      <Form>
        <label htmlFor="name">Nombre completo</label>
        <Field id="name" name="name" placeholder="Tu nombre" />
        <ErrorMessage name="name" component="span" className="field-error text-xs text-raspberry" />
        <label htmlFor="email">Correo electrónico</label>
        <Field id="email" name="email" type="email" placeholder="tu@email.com" />
        <ErrorMessage
          name="email"
          component="span"
          className="field-error text-xs text-raspberry"
        />
        <label htmlFor="subject">Asunto</label>
        <Field id="subject" name="subject" placeholder="¿En qué podemos ayudarte?" />
        <PhoneLadaField regionName="region" ladaName="lada" numberName="phone" />
        <label htmlFor="message">Cuéntanos un poco más</label>
        <Field
          as="textarea"
          id="message"
          name="message"
          rows={4}
          placeholder="¿Qué tienes en mente?"
        />
        <ErrorMessage
          name="message"
          component="span"
          className="field-error text-xs text-raspberry"
        />
        <Button type="submit">Enviar mensaje</Button>
      </Form>
    </Formik>
  );
}
