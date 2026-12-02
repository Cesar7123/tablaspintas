"use client";

import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Button } from "../atoms/Button";
import { api } from "@/lib/api";
import { useAuth } from "../auth/AuthContext";
import { notifyError, notifySuccess } from "@/lib/alerts";

export function ContactForm() {
  const { user } = useAuth();

  return (
    <Formik
      enableReinitialize
      initialValues={{
        name: user?.full_name ?? "",
        email: user?.email ?? "",
        phone: user?.phone ?? "",
        subject: "Información general",
        message: "",
      }}
      validationSchema={Yup.object({
        name: Yup.string()
          .min(2, "Escribe tu nombre completo")
          .required("Tu nombre es obligatorio"),
        email: Yup.string().email("Usa un correo válido").required("Tu correo es obligatorio"),
        phone: Yup.string(),
        message: Yup.string()
          .min(10, "Cuéntanos un poco más")
          .required("El mensaje es obligatorio"),
      })}
      onSubmit={async (values, actions) => {
        try {
          await api.contact(values);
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
        <label htmlFor="phone">Teléfono</label>
        <Field id="phone" name="phone" type="tel" placeholder="+52 55 0000 0000" />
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
