"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleX } from "lucide-react";
import { Brand } from "@/components/atoms/Brand";
import {
  clearCheckoutReturnContext,
  readCheckoutReturnContext,
  type CheckoutReturnContext,
} from "@/lib/checkout-return";

export default function CheckoutCancelPage() {
  const [context, setContext] = useState<CheckoutReturnContext | null>(null);

  useEffect(() => {
    const savedContext = readCheckoutReturnContext();
    setContext(savedContext);
    clearCheckoutReturnContext();
  }, []);

  return (
    <main className="checkout-return-page">
      <Link className="checkout-return-brand" href="/">
        <Brand />
      </Link>
      <section className="checkout-return-card">
        <span className="checkout-return-icon cancelled">
          <CircleX aria-hidden="true" size={30} />
        </span>
        <p className="checkout-v2-eyebrow">TABLAS PINTAS · CHECKOUT</p>
        <h1>Pago cancelado</h1>
        <p>
          No se confirmó tu pago y el curso no se ha activado. Si llegaste aquí por error, puedes
          revisar el estado de tu inscripción en tu academia.
        </p>
        <div className="checkout-return-actions">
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
  );
}
