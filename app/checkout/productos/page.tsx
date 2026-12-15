"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Formik, type FormikHelpers } from "formik";
import * as Yup from "yup";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  LockKeyhole,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { Brand } from "@/components/atoms/Brand";
import { PhoneField } from "@/components/molecules/PhoneField";
import { formatMxn } from "@/components/molecules/ProductCard";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError, resolveAssetUrl, type FulfillmentType, type OrderRequest } from "@/lib/api";
import {
  CART_MAX_QUANTITY,
  hydrateCart,
  selectCartCount,
  useCartStore,
  type CartItem,
} from "@/lib/cart-store";
import { notifyError, notifyOrderCreated } from "@/lib/alerts";
import { composePhone, DEFAULT_PHONE_COUNTRY, isValidPhoneNumber } from "@/lib/phone";

const NOTES_MAX = 500;

const FULFILLMENT_OPTIONS: { value: FulfillmentType; label: string; hint: string }[] = [
  { value: "pickup_branch", label: "Recoger en sucursal", hint: "Sin costo de envío." },
  { value: "shipping_zmg", label: "Envío en ZMG", hint: "Zona Metropolitana de Guadalajara." },
  { value: "shipping_outside_zmg", label: "Envío fuera de ZMG", hint: "Resto del país." },
];

type FormValues = {
  fulfillment_type: FulfillmentType;
  customer_name: string;
  phone_country: string;
  phone_number: string;
  customer_email: string;
  address: string;
  notes: string;
};

const initialValues: FormValues = {
  fulfillment_type: "pickup_branch",
  customer_name: "",
  phone_country: DEFAULT_PHONE_COUNTRY,
  phone_number: "",
  customer_email: "",
  address: "",
  notes: "",
};

const schema = Yup.object({
  fulfillment_type: Yup.mixed<FulfillmentType>()
    .oneOf(FULFILLMENT_OPTIONS.map((option) => option.value))
    .required(),
  customer_name: Yup.string()
    .trim()
    .min(3, "Escribe tu nombre completo.")
    .max(120, "El nombre es demasiado largo.")
    .required("Escribe tu nombre."),
  phone_country: Yup.string().required("Elige un país."),
  phone_number: Yup.string()
    .required("Escribe tu teléfono.")
    .test("phone", "Revisa el teléfono (6 a 12 dígitos).", (value) =>
      isValidPhoneNumber(value ?? ""),
    ),
  customer_email: Yup.string()
    .trim()
    .max(254, "El correo es demasiado largo.")
    .test(
      "email",
      "Revisa el correo electrónico.",
      (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    ),
  address: Yup.string().when("fulfillment_type", {
    is: (value: FulfillmentType) => value !== "pickup_branch",
    then: (base) =>
      base
        .trim()
        .min(10, "Escribe la dirección completa de envío.")
        .max(300, "La dirección es demasiado larga.")
        .required("La dirección es obligatoria para envíos."),
    otherwise: (base) => base.notRequired(),
  }),
  notes: Yup.string().max(NOTES_MAX, `Máximo ${NOTES_MAX} caracteres.`),
});

export default function ProductCheckoutPage() {
  const items = useCartStore((state) => state.items);
  const count = useCartStore(selectCartCount);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const remove = useCartStore((state) => state.remove);
  const clear = useCartStore((state) => state.clear);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void hydrateCart().finally(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const estimatedTotal = items.reduce(
    (total, item) => total + Number(item.snapshot.price_mxn) * item.quantity,
    0,
  );

  const submit = async (values: FormValues, helpers: FormikHelpers<FormValues>) => {
    if (!items.length) return;
    const isShipping = values.fulfillment_type !== "pickup_branch";
    const body: OrderRequest = {
      items: items.map((item) => ({ product_id: item.product_id, quantity: item.quantity })),
      fulfillment_type: values.fulfillment_type,
      customer_name: values.customer_name.trim(),
      customer_phone: composePhone(values.phone_country, values.phone_number),
      customer_email: values.customer_email.trim() || undefined,
      address: isShipping ? values.address.trim() : undefined,
      notes: values.notes.trim() || undefined,
    };

    try {
      const order = await api.createOrder(body);
      const whatsappUrl = validateWhatsappUrl(order.whatsapp_url);
      // El pedido ya existe en el servidor: el carrito se vacía antes de salir.
      clear();
      await notifyOrderCreated(order.folio);
      window.location.assign(whatsappUrl);
    } catch (err) {
      helpers.setSubmitting(false);
      const message = checkoutErrorMessage(err);
      void notifyError("No pudimos crear tu pedido", message);
    }
  };

  return (
    <div className="checkout-v2-shell">
      <header className="checkout-v2-nav">
        <Link href="/" aria-label="Tablas Pintas, inicio">
          <Brand />
        </Link>
        <Link className="checkout-v2-back" href="/productos">
          <ArrowLeft aria-hidden="true" size={16} />
          <span>Seguir comprando</span>
        </Link>
      </header>

      <main className="checkout-v2-page">
        <div className="checkout-v2-intro">
          <p className="checkout-v2-eyebrow">TU CARRITO</p>
          <h1>
            Tus <em>tablas.</em>
          </h1>
          <p>Revisa tus productos y elige cómo recibirlos. Confirmamos tu pedido por WhatsApp.</p>
        </div>

        {!ready ? (
          <p className="checkout-v2-loading" role="status">
            Cargando tu carrito...
          </p>
        ) : items.length === 0 ? (
          <section className="checkout-v2-card cart-empty">
            <ShoppingBag aria-hidden="true" size={28} />
            <h2>Tu carrito está vacío</h2>
            <p>Agrega tablas desde el catálogo para armar tu pedido.</p>
            <Link className="checkout-v2-submit" href="/productos">
              <span>Ver productos</span>
              <ArrowUpRight aria-hidden="true" size={19} />
            </Link>
          </section>
        ) : (
          <div className="checkout-v2-grid">
            <section className="checkout-v2-card" aria-labelledby="cart-title">
              <div className="checkout-v2-card-heading">
                <div>
                  <p className="checkout-v2-eyebrow">PRODUCTOS</p>
                  <h2 id="cart-title">Resumen del carrito</h2>
                </div>
                <span className="checkout-v2-step">01</span>
              </div>

              <ul className="cart-list">
                {items.map((item) => (
                  <CartRow
                    key={item.product_id}
                    item={item}
                    onQuantity={(quantity) => setQuantity(item.product_id, quantity)}
                    onRemove={() => remove(item.product_id)}
                  />
                ))}
              </ul>

              <dl className="checkout-v2-details">
                <div>
                  <dt>Productos</dt>
                  <dd>{count} unidades</dd>
                </div>
                <div className="checkout-v2-price-row">
                  <dt>Total estimado</dt>
                  <dd>{formatMxn(estimatedTotal)} MXN</dd>
                </div>
              </dl>

              <div className="checkout-v2-server-note">
                <ShieldCheck aria-hidden="true" size={19} />
                <p>
                  Total de productos. Envío lo confirma un asesor. El total final lo calcula el
                  servidor al crear tu pedido.
                </p>
              </div>
            </section>

            <section className="checkout-v2-card" aria-labelledby="order-form-title">
              <div className="checkout-v2-card-heading">
                <div>
                  <p className="checkout-v2-eyebrow">ENTREGA Y CONTACTO</p>
                  <h2 id="order-form-title">Datos del pedido</h2>
                </div>
                <span className="checkout-v2-step">02</span>
              </div>

              <div className="checkout-v2-secure">
                <LockKeyhole aria-hidden="true" size={16} />
                <span>Pago en línea con Stripe próximamente.</span>
              </div>

              <Formik<FormValues>
                initialValues={initialValues}
                validationSchema={schema}
                onSubmit={submit}
              >
                {({
                  values,
                  errors,
                  touched,
                  handleChange,
                  handleBlur,
                  handleSubmit,
                  isSubmitting,
                  setFieldValue,
                }) => {
                  const isShipping = values.fulfillment_type !== "pickup_branch";
                  const fieldError = (name: keyof FormValues) =>
                    touched[name] && errors[name] ? String(errors[name]) : undefined;
                  return (
                    <form className="cart-form" onSubmit={handleSubmit} noValidate>
                      <fieldset className="checkout-v2-methods">
                        <legend className="checkout-v2-legend">Entrega</legend>
                        {FULFILLMENT_OPTIONS.map((option) => {
                          const selected = values.fulfillment_type === option.value;
                          return (
                            <label
                              key={option.value}
                              className={`checkout-v2-method${selected ? " selected" : ""}`}
                            >
                              <input
                                type="radio"
                                name="fulfillment_type"
                                value={option.value}
                                checked={selected}
                                onChange={handleChange}
                              />
                              <span className="checkout-v2-method-copy">
                                <strong>{option.label}</strong>
                                <small>{option.hint}</small>
                              </span>
                              <span className="checkout-v2-radio" aria-hidden="true">
                                {selected && <Check size={13} />}
                              </span>
                            </label>
                          );
                        })}
                      </fieldset>
                      <p className="cart-hint">
                        El costo de envío lo calcula un asesor por WhatsApp.
                      </p>

                      <div className="cart-field">
                        <label htmlFor="customer_name">Nombre completo</label>
                        <Input
                          id="customer_name"
                          name="customer_name"
                          autoComplete="name"
                          value={values.customer_name}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          aria-invalid={Boolean(fieldError("customer_name"))}
                        />
                        {fieldError("customer_name") && (
                          <span className="field-error">{fieldError("customer_name")}</span>
                        )}
                      </div>

                      <PhoneField countryName="phone_country" numberName="phone_number" />

                      <div className="cart-field">
                        <label htmlFor="customer_email">Correo (opcional)</label>
                        <Input
                          id="customer_email"
                          name="customer_email"
                          type="email"
                          autoComplete="email"
                          value={values.customer_email}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          aria-invalid={Boolean(fieldError("customer_email"))}
                        />
                        {fieldError("customer_email") && (
                          <span className="field-error">{fieldError("customer_email")}</span>
                        )}
                      </div>

                      {isShipping && (
                        <div className="cart-field">
                          <label htmlFor="address">Dirección de envío</label>
                          <Textarea
                            id="address"
                            name="address"
                            rows={3}
                            autoComplete="street-address"
                            value={values.address}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            aria-invalid={Boolean(fieldError("address"))}
                          />
                          {fieldError("address") && (
                            <span className="field-error">{fieldError("address")}</span>
                          )}
                        </div>
                      )}

                      <div className="cart-field">
                        <label htmlFor="notes">Notas (opcional)</label>
                        <Textarea
                          id="notes"
                          name="notes"
                          rows={3}
                          maxLength={NOTES_MAX}
                          value={values.notes}
                          onChange={(event) =>
                            setFieldValue("notes", event.target.value.slice(0, NOTES_MAX))
                          }
                          onBlur={handleBlur}
                          aria-describedby="notes-counter"
                        />
                        <span id="notes-counter" className="cart-counter">
                          {values.notes.length}/{NOTES_MAX}
                        </span>
                        {fieldError("notes") && (
                          <span className="field-error">{fieldError("notes")}</span>
                        )}
                      </div>

                      <button
                        className="checkout-v2-submit"
                        type="submit"
                        disabled={isSubmitting || items.length === 0}
                      >
                        <span>
                          {isSubmitting ? "Creando tu pedido..." : "Confirmar pedido por WhatsApp"}
                        </span>
                        {isSubmitting ? (
                          <span className="checkout-v2-spinner" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight aria-hidden="true" size={19} />
                        )}
                      </button>
                    </form>
                  );
                }}
              </Formik>

              <p className="checkout-v2-terms">
                Al confirmar, creamos tu pedido y te llevamos a WhatsApp con un asesor. Tus datos
                solo se usan para coordinar tu pedido.
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function CartRow({
  item,
  onQuantity,
  onRemove,
}: {
  item: CartItem;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  const image = resolveAssetUrl(item.snapshot.image_url);
  const lineTotal = Number(item.snapshot.price_mxn) * item.quantity;
  return (
    <li className="cart-row">
      <div className="cart-row-media">
        {image ? <img src={image} alt="" /> : <span aria-hidden="true">TP</span>}
      </div>
      <div className="cart-row-info">
        <h3>{item.snapshot.title}</h3>
        <p>{formatMxn(item.snapshot.price_mxn)} c/u</p>
        <div className="cart-row-controls">
          <div
            className="product-qty"
            role="group"
            aria-label={`Cantidad de ${item.snapshot.title}`}
          >
            <button
              type="button"
              onClick={() => onQuantity(item.quantity - 1)}
              disabled={item.quantity <= 1}
              aria-label="Disminuir cantidad"
            >
              <Minus aria-hidden="true" size={14} />
            </button>
            <output aria-live="polite">{item.quantity}</output>
            <button
              type="button"
              onClick={() => onQuantity(item.quantity + 1)}
              disabled={item.quantity >= CART_MAX_QUANTITY}
              aria-label="Aumentar cantidad"
            >
              <Plus aria-hidden="true" size={14} />
            </button>
          </div>
          <button type="button" className="cart-remove" onClick={onRemove}>
            <Trash2 aria-hidden="true" size={14} />
            Quitar
          </button>
        </div>
      </div>
      <strong className="cart-row-total">{formatMxn(lineTotal)}</strong>
    </li>
  );
}

function validateWhatsappUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("No recibimos el enlace de WhatsApp. Intenta de nuevo.");
  }
  const host = url.hostname.toLowerCase();
  const isWhatsapp =
    host === "wa.me" ||
    host.endsWith(".wa.me") ||
    host === "whatsapp.com" ||
    host.endsWith(".whatsapp.com");
  if (url.protocol !== "https:" || !isWhatsapp) {
    throw new Error("El enlace de WhatsApp no es válido.");
  }
  return url.toString();
}

function checkoutErrorMessage(err: unknown) {
  if (err instanceof ApiError) {
    if (err.status === 422 || err.code === "VALIDATION_ERROR") {
      return err.message || "Revisa los datos del pedido.";
    }
    if (err.status === 400 || err.status === 404) {
      return "Uno o más productos ya no están disponibles. Revisa tu carrito e inténtalo de nuevo.";
    }
    if (err.status >= 500) {
      return "No pudimos crear tu pedido por el momento. Inténtalo más tarde.";
    }
    return err.message || "No pudimos crear tu pedido.";
  }
  return err instanceof Error ? err.message : "No pudimos crear tu pedido. Inténtalo de nuevo.";
}
