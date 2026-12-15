"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { resolveAssetUrl, type ProductItem } from "@/lib/api";
import { useCartStore, type AddResult } from "@/lib/cart-store";
import { notifyError, notifySuccess } from "@/lib/alerts";
import { ProductChips } from "./ProductChips";

export const formatMxn = (value: number) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 2,
  }).format(Number(value));

export function servingsLabel(min: number, max: number) {
  return min === max ? `Para ${min} personas` : `Para ${min} a ${max} personas`;
}

/** Agrega 1 (o N) unidades y comunica el resultado. Compartido por tarjeta y detalle. */
export function addProductToCart(product: ProductItem, quantity = 1): AddResult {
  const result = useCartStore.getState().add(product, quantity);
  if (result === "full") {
    void notifyError(
      "Carrito lleno",
      "Puedes tener hasta 20 productos distintos. Quita alguno para agregar otro.",
    );
  } else {
    void notifySuccess("Agregado al carrito", product.title);
  }
  return result;
}

export function ProductCard({ product }: { product: ProductItem }) {
  const href = `/productos/${product.id}`;
  const image = resolveAssetUrl(product.image_url);

  return (
    <article className="product-card">
      <Link className="product-card-media" href={href} aria-label={`Ver ${product.title}`}>
        {image ? <img src={image} alt="" loading="lazy" /> : <span aria-hidden="true">TP</span>}
        <span className="product-card-badge">
          {servingsLabel(product.servings_min, product.servings_max)}
        </span>
      </Link>

      <div className="product-card-body">
        <h3>
          <Link href={href}>{product.title}</Link>
        </h3>
        <p className="product-card-desc">{product.description}</p>
        <ProductChips ingredients={product.ingredients} max={4} />

        <div className="product-card-footer">
          <strong className="product-card-price">{formatMxn(product.price_mxn)}</strong>
          <button
            type="button"
            className="product-card-add"
            onClick={() => addProductToCart(product)}
          >
            <ShoppingBag aria-hidden="true" size={15} />
            Agregar al carrito
          </button>
        </div>
      </div>
    </article>
  );
}
