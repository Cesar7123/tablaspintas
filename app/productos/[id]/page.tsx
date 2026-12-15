"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Minus, Plus, ShoppingBag } from "lucide-react";
import { Navigation } from "@/components/organisms/Navigation";
import { Footer } from "@/components/organisms/Footer";
import { ProductChips } from "@/components/molecules/ProductChips";
import { addProductToCart, formatMxn, servingsLabel } from "@/components/molecules/ProductCard";
import { api, ApiError, resolveAssetUrl, type ProductItem } from "@/lib/api";
import { CART_MAX_QUANTITY, hydrateCart } from "@/lib/cart-store";
import { notifyError } from "@/lib/alerts";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [product, setProduct] = useState<ProductItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    hydrateCart();
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    api
      .product(id)
      .then((data) => {
        if (active) setProduct(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          return;
        }
        const message = err instanceof Error ? err.message : "No pudimos cargar este producto.";
        void notifyError("No pudimos cargar este producto", message);
        setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const image = product ? resolveAssetUrl(product.image_url) : "";

  return (
    <>
      <Navigation solid />
      <main className="product-detail-page">
        <Link className="product-back" href="/productos">
          <ArrowLeft aria-hidden="true" size={16} />
          <span>Volver a productos</span>
        </Link>

        {loading ? (
          <p className="product-state" role="status">
            Cargando producto...
          </p>
        ) : notFound || !product ? (
          <div className="product-state">
            <p>Este producto no está disponible.</p>
            <Link href="/productos">Ver todos los productos</Link>
          </div>
        ) : (
          <article className="product-detail">
            <div className="product-detail-media">
              {image ? <img src={image} alt={product.title} /> : <span aria-hidden="true">TP</span>}
            </div>

            <div className="product-detail-info">
              <p className="product-detail-eyebrow">
                {servingsLabel(product.servings_min, product.servings_max)}
              </p>
              <h1>{product.title}</h1>
              <p className="product-detail-desc">{product.description}</p>

              <h2 className="product-detail-label">Ingredientes</h2>
              <ProductChips ingredients={product.ingredients} />

              <div className="product-detail-buy">
                <strong className="product-detail-price">
                  {formatMxn(product.price_mxn)}
                  <small> MXN</small>
                </strong>

                <div className="product-qty" role="group" aria-label="Cantidad">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Disminuir cantidad"
                  >
                    <Minus aria-hidden="true" size={14} />
                  </button>
                  <output aria-live="polite">{quantity}</output>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(CART_MAX_QUANTITY, q + 1))}
                    disabled={quantity >= CART_MAX_QUANTITY}
                    aria-label="Aumentar cantidad"
                  >
                    <Plus aria-hidden="true" size={14} />
                  </button>
                </div>

                <button
                  type="button"
                  className="product-detail-add"
                  onClick={() => addProductToCart(product, quantity)}
                >
                  <ShoppingBag aria-hidden="true" size={16} />
                  Agregar al carrito
                </button>
              </div>

              <p className="product-detail-note">
                El total de productos se confirma al generar tu pedido. El envío lo calcula un
                asesor por WhatsApp.
              </p>
              <Link className="product-detail-cart" href="/checkout/productos">
                Ir al carrito
              </Link>
            </div>
          </article>
        )}
      </main>
      <Footer />
    </>
  );
}
