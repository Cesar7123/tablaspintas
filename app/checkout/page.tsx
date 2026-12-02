"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, LockKeyhole, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/atoms/Brand";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/components/auth/AuthContext";
import { api, ApiError, Course, resolveAssetUrl } from "@/lib/api";
import { saveCheckoutReturnContext, type CheckoutProvider } from "@/lib/checkout-return";
import { notifyError } from "@/lib/alerts";

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <main className="checkout-v2-page">
          <p className="checkout-v2-loading">Cargando checkout...</p>
        </main>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}

function CheckoutContent() {
  const { user, isInitialized } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("course") || params.get("curso");
  const [course, setCourse] = useState<Course | null>(null);
  const [courseLoading, setCourseLoading] = useState(true);
  const [provider, setProvider] = useState<CheckoutProvider>("stripe");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setCourse(null);

    if (!id) {
      const message =
        "No encontramos el curso que quieres comprar. Vuelve al catálogo e inténtalo de nuevo.";
      setCourseLoading(false);

      void notifyError("Curso no disponible", message);
      return () => {
        cancelled = true;
      };
    }

    setCourseLoading(true);
    api
      .course(id)
      .then((data) => {
        if (!cancelled) setCourse(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "No pudimos cargar este curso.";

          void notifyError("No pudimos cargar este curso", message);
        }
      })
      .finally(() => {
        if (!cancelled) setCourseLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const startCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!course || !user || loading) return;

    setLoading(true);
    try {
      // El importe no se envía desde el navegador: el backend consulta el precio vigente.
      const response = await api.checkout({
        course_id: course.id,
        currency: "MXN",
        provider,
      });
      const expectedId =
        provider === "stripe" ? response.checkout_session_id : response.checkout_order_id;
      const unexpectedId =
        provider === "stripe" ? response.checkout_order_id : response.checkout_session_id;
      if (!expectedId?.trim() || unexpectedId) {
        throw new Error("La pasarela devolvió una orden incompleta o de otro proveedor.");
      }
      const checkoutUrl = validateCheckoutUrl(response.checkout_url, provider);
      saveCheckoutReturnContext({ course_id: course.id, provider });
      window.location.assign(checkoutUrl);
    } catch (err) {
      let message: string;
      let recovery: { href: string; label: string } | undefined;
      if (err instanceof ApiError && err.status === 401) {
        message = "Tu sesión venció. Inicia sesión para continuar con el pago.";
        recovery = { href: "/login", label: "Iniciar sesión" };
      } else if (err instanceof ApiError && err.status === 404) {
        message = "Este curso no está disponible para comprar.";
        recovery = { href: "/cursos", label: "Volver al catálogo" };
      } else if (err instanceof ApiError && err.status === 409) {
        let existingStatus: string | undefined;
        try {
          const enrollments = await api.myCourses("limit=50");
          existingStatus = enrollments.courses.find(
            (item) => item.id === course.id || item.course_id === course.id,
          )?.status;
        } catch {
          // The conflict response remains useful even if the enrollment refresh fails.
        }
        message =
          existingStatus === "pending"
            ? "Ya existe un pago pendiente para este curso. No iniciaremos otro checkout. Revisa tu academia para consultar el estado."
            : existingStatus === "active" || existingStatus === "completed"
              ? "Ya tienes una inscripción activa para este curso."
              : "Ya existe una compra o un checkout pendiente para este curso. Revisa tu academia antes de volver a intentarlo.";
        recovery = { href: "/dashboard", label: "Revisar mi academia" };
      } else if (err instanceof ApiError && err.status === 400) {
        message = err.message || "No se puede comprar este curso con los datos actuales.";
      } else if (err instanceof ApiError && err.status >= 500) {
        message = "No pudimos iniciar el pago por el momento. Inténtalo de nuevo más tarde.";
      } else {
        message =
          err instanceof Error ? err.message : "No pudimos iniciar el pago. Inténtalo de nuevo.";
      }

      const result = await notifyError("No pudimos iniciar el pago", message, recovery?.label);
      if (recovery && result.isConfirmed) router.push(recovery.href);
      setLoading(false);
    }
  };

  const formattedPrice = course
    ? new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "MXN",
        maximumFractionDigits: 2,
      }).format(Number(course.price_mxn))
    : "";
  const courseDate = course ? formatCourseDate(course.date_of_transmission) : "";

  return (
    <ProtectedRoute>
      <div className="checkout-v2-shell">
        <header className="checkout-v2-nav">
          <Link href="/" aria-label="Tablas Pintas, inicio">
            <Brand />
          </Link>
          <Link className="checkout-v2-back" href={course ? `/cursos/${course.id}` : "/cursos"}>
            <ArrowLeft aria-hidden="true" size={16} />
            <span>{course ? "Volver al curso" : "Volver a cursos"}</span>
          </Link>
        </header>

        <main className="checkout-v2-page">
          <div className="checkout-v2-intro">
            <p className="checkout-v2-eyebrow">INSCRIPCIÓN SEGURA</p>
            <h1>
              Tu próximo paso <em>creativo.</em>
            </h1>
            <p>Revisa tu curso y elige cómo quieres completar tu pago.</p>
          </div>

          {courseLoading ? (
            <p className="checkout-v2-loading" role="status">
              Cargando los detalles del curso...
            </p>
          ) : course ? (
            <div className="checkout-v2-grid">
              <section className="checkout-v2-card checkout-v2-order" aria-labelledby="order-title">
                <div className="checkout-v2-card-heading">
                  <div>
                    <p className="checkout-v2-eyebrow">TU SELECCIÓN</p>
                    <h2 id="order-title">Resumen del pedido</h2>
                  </div>
                  <span className="checkout-v2-step">01</span>
                </div>

                <div className="checkout-v2-course">
                  <div className="checkout-v2-course-image">
                    {course.thumbnail_url ? (
                      <img src={resolveAssetUrl(course.thumbnail_url)} alt="" />
                    ) : (
                      <span aria-hidden="true">TP</span>
                    )}
                  </div>
                  <div className="checkout-v2-course-info">
                    <span className="checkout-v2-course-label">CURSO EN LÍNEA</span>
                    <h3>{course.title}</h3>
                    <p>Imparte {course.instructor_name}</p>
                  </div>
                </div>

                <dl className="checkout-v2-details">
                  {courseDate && (
                    <div>
                      <dt>Próxima sesión</dt>
                      <dd>{courseDate}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Acceso al curso</dt>
                    <dd>{course.duration_days} días</dd>
                  </div>
                  <div className="checkout-v2-price-row">
                    <dt>Precio del curso</dt>
                    <dd>{formattedPrice} MXN</dd>
                  </div>
                </dl>

                <div className="checkout-v2-server-note">
                  <ShieldCheck aria-hidden="true" size={19} />
                  <p>
                    El total definitivo lo calcula el servidor al crear tu orden, usando el precio
                    vigente del curso. No enviamos importes modificables desde tu navegador.
                  </p>
                </div>
              </section>

              <section
                className="checkout-v2-card checkout-v2-payment"
                aria-labelledby="payment-title"
              >
                <div className="checkout-v2-card-heading">
                  <div>
                    <p className="checkout-v2-eyebrow">PAGO</p>
                    <h2 id="payment-title">Elige cómo pagar</h2>
                  </div>
                  <span className="checkout-v2-step">02</span>
                </div>

                <div className="checkout-v2-secure">
                  <LockKeyhole aria-hidden="true" size={16} />
                  <span>Pago seguro procesado por el proveedor</span>
                </div>

                <form onSubmit={startCheckout}>
                  <fieldset className="checkout-v2-methods">
                    <legend className="checkout-v2-legend">Selecciona una pasarela</legend>
                    <label
                      className={`checkout-v2-method${provider === "stripe" ? " selected" : ""}`}
                    >
                      <input
                        type="radio"
                        name="payment-provider"
                        value="stripe"
                        checked={provider === "stripe"}
                        onChange={() => setProvider("stripe")}
                      />
                      <span className="checkout-v2-method-mark stripe-mark" aria-hidden="true">
                        S
                      </span>
                      <span className="checkout-v2-method-copy">
                        <strong>Tarjeta con Stripe</strong>
                        <small>Visa, Mastercard y más</small>
                      </span>
                      <span className="checkout-v2-radio" aria-hidden="true">
                        {provider === "stripe" && <Check size={13} />}
                      </span>
                    </label>

                    <label
                      className={`checkout-v2-method${provider === "paypal" ? " selected" : ""}`}
                    >
                      <input
                        type="radio"
                        name="payment-provider"
                        value="paypal"
                        checked={provider === "paypal"}
                        onChange={() => setProvider("paypal")}
                      />
                      <span className="checkout-v2-method-mark paypal-mark" aria-hidden="true">
                        P
                      </span>
                      <span className="checkout-v2-method-copy">
                        <strong>PayPal</strong>
                        <small>Paga con tu cuenta PayPal</small>
                      </span>
                      <span className="checkout-v2-radio" aria-hidden="true">
                        {provider === "paypal" && <Check size={13} />}
                      </span>
                    </label>
                  </fieldset>

                  <button
                    className="checkout-v2-submit"
                    type="submit"
                    disabled={loading || !isInitialized || !user}
                  >
                    <span>
                      {loading
                        ? "Preparando tu orden..."
                        : `Continuar con ${provider === "stripe" ? "Stripe" : "PayPal"}`}
                    </span>
                    {loading ? (
                      <span className="checkout-v2-spinner" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight aria-hidden="true" size={19} />
                    )}
                  </button>
                </form>

                <p className="checkout-v2-terms">
                  Al continuar, serás redirigido a {provider === "stripe" ? "Stripe" : "PayPal"}{" "}
                  para completar el pago. Tus datos de pago no se almacenan en Tablas Pintas.
                </p>
              </section>
            </div>
          ) : null}

          {user && course && (
            <p className="checkout-v2-account">
              Comprando como <strong>{user.email}</strong>
            </p>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}

function formatCourseDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("es-MX", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

function validateCheckoutUrl(value: string, provider: CheckoutProvider) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("La pasarela no devolvió una dirección de pago válida.");
  }

  const hostname = url.hostname.toLowerCase();
  const isStripeHost = hostname === "stripe.com" || hostname.endsWith(".stripe.com");
  const isPayPalHost = hostname === "paypal.com" || hostname.endsWith(".paypal.com");
  if (
    url.protocol !== "https:" ||
    (provider === "stripe" && !isStripeHost) ||
    (provider === "paypal" && !isPayPalHost)
  ) {
    throw new Error("La dirección de pago no corresponde a la pasarela seleccionada.");
  }

  return url.toString();
}
