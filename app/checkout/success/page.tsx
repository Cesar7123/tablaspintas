"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock3, RefreshCw } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/components/auth/AuthContext";
import {
  clearCheckoutReturnContext,
  readCheckoutReturnContext,
  type CheckoutReturnContext,
} from "@/lib/checkout-return";
import { api } from "@/lib/api";
import { notifyError, notifyInfo, notifySuccess } from "@/lib/alerts";

type VerificationState =
  | "checking"
  | "confirmed"
  | "manual_access"
  | "pending"
  | "error"
  | "missing";

export default function CheckoutSuccessPage() {
  const { user, isLoading, isInitialized } = useAuth();
  const [context, setContext] = useState<CheckoutReturnContext | null>(null);
  const [contextLoaded, setContextLoaded] = useState(false);
  const [state, setState] = useState<VerificationState>("checking");
  const [courseTitle, setCourseTitle] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    setContext(readCheckoutReturnContext());
    setContextLoaded(true);
  }, []);

  useEffect(() => {
    if (!contextLoaded) return;
    if (!context) {
      setState("missing");
      return;
    }
    if (!isInitialized || isLoading) return;
    if (!user) {
      setState("error");
      return;
    }

    let cancelled = false;
    setState("checking");

    const verifyPayment = async () => {
      for (let attempt = 0; attempt < 6; attempt += 1) {
        try {
          const response = await api.myCourses("limit=50");
          if (cancelled) return;
          const enrollment = response.courses.find(
            (course) => course.id === context.course_id || course.course_id === context.course_id,
          );
          if (enrollment) setCourseTitle(enrollment.title);

          const hasAccess =
            enrollment?.status === "active" || enrollment?.status === "completed";
          if (hasAccess && enrollment?.payment_status === "completed") {
            setState("confirmed");
            clearCheckoutReturnContext();
            return;
          }
          if (hasAccess && enrollment?.access_override === "granted") {
            setState("manual_access");
            clearCheckoutReturnContext();
            return;
          }
        } catch {
          if (cancelled) return;
          setState("error");
          return;
        }

        if (attempt < 5) {
          await new Promise((resolve) => window.setTimeout(resolve, 1200 + attempt * 900));
          if (cancelled) return;
        }
      }

      if (!cancelled) {
        setState("pending");
        clearCheckoutReturnContext();
      }
    };

    void verifyPayment();
    return () => {
      cancelled = true;
    };
  }, [context, contextLoaded, isInitialized, isLoading, retry, user]);

  const message = verificationMessage(state, courseTitle);

  useEffect(() => {
    if (state === "checking") return;
    const notification = verificationMessage(state, courseTitle);
    if (state === "confirmed") {
      void notifySuccess(notification.title, notification.description);
    } else if (state === "error") {
      void notifyError(notification.title, notification.description);
    } else {
      void notifyInfo(notification.title, notification.description);
    }
  }, [state, courseTitle]);

  return (
    <ProtectedRoute>
      <main className="checkout-return-page">
        <section className="checkout-return-card" aria-live="polite">
          <span className={`checkout-return-icon ${state}`}>
            {state === "confirmed" ? (
              <CheckCircle2 aria-hidden="true" size={30} />
            ) : state === "error" ? (
              <RefreshCw aria-hidden="true" size={28} />
            ) : (
              <Clock3 aria-hidden="true" size={28} />
            )}
          </span>
          <p className="checkout-v2-eyebrow">TABLAS PINTAS · CHECKOUT</p>
           <h1>{message.title}</h1>
           <p>{message.description}</p>

          {state === "checking" && (
            <span className="checkout-return-spinner" role="status">
              Verificando con el servidor…
            </span>
          )}

          <div className="checkout-return-actions">
            {state === "error" && context && user && (
              <button
                type="button"
                className="checkout-v2-submit"
                onClick={() => setRetry((current) => current + 1)}
              >
                <span>Reintentar verificación</span>
                <RefreshCw aria-hidden="true" size={18} />
              </button>
            )}
            <Link className="checkout-return-primary" href="/dashboard">
              Ir a mi academia
            </Link>
            {context && (
              <Link className="checkout-return-secondary" href={`/cursos/${context.course_id}`}>
                Volver al curso
              </Link>
            )}
          </div>
        </section>
      </main>
    </ProtectedRoute>
  );
}

function verificationMessage(state: VerificationState, courseTitle: string) {
  const title = courseTitle ? `“${courseTitle}”` : "tu inscripción";
  switch (state) {
    case "confirmed":
      return {
        title: "¡Pago confirmado!",
        description: `${title} ya está activa. Encontrarás el curso en tu academia.`,
      };
    case "manual_access":
      return {
        title: "Acceso habilitado por administración",
        description:
          `${title} ya está disponible en tu academia. El pago sigue pendiente de confirmación; ` +
          "esta autorización manual no confirma un cobro.",
      };
    case "pending":
      return {
        title: "Estamos confirmando tu pago",
        description:
          "La pasarela todavía no ha confirmado la inscripción. Puede tardar unos minutos; el acceso se habilitará cuando el backend reciba y valide la confirmación.",
      };
    case "error":
      return {
        title: "No pudimos verificar el estado",
        description:
          "No significa que el pago haya fallado. Intenta consultar de nuevo o revisa tu academia más tarde.",
      };
    case "missing":
      return {
        title: "Revisa el estado en tu academia",
        description:
          "No encontramos la referencia de este checkout. La redirección de la pasarela no confirma por sí sola el pago.",
      };
    default:
      return {
        title: "Estamos confirmando tu pago",
        description:
          "Consultamos el estado de tu inscripción con el servidor. No cierres esta página todavía.",
      };
  }
}
