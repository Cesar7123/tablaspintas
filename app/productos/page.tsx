"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { InteriorHeader } from "@/components/organisms/InteriorHeader";
import { Footer } from "@/components/organisms/Footer";
import { EditorialTitle } from "@/components/molecules/EditorialTitle";
import { ProductCard } from "@/components/molecules/ProductCard";
import { api, type CmsPageContent, type Pagination, type ProductItem } from "@/lib/api";
import { hydrateCart } from "@/lib/cart-store";
import { notifyError } from "@/lib/alerts";

const PAGE_SIZE = 12;

export default function ProductsCatalogPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [content, setContent] = useState<CmsPageContent | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    hydrateCart();
  }, []);

  useEffect(() => {
    let active = true;
    api
      .content("products")
      .then((data) => {
        if (active) setContent(data);
      })
      .catch(() => {
        // The current literal header remains usable when the products CMS page is unavailable.
      });
    return () => {
      active = false;
    };
  }, []);

  const load = useCallback(async (nextPage: number) => {
    const query = `page=${nextPage}&limit=${PAGE_SIZE}`;
    const data = await api.products(query);
    return data;
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    load(1)
      .then((data) => {
        if (!active) return;
        setProducts(data.products);
        setPagination(data.pagination);
        setPage(1);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message = err instanceof Error ? err.message : "No pudimos cargar los productos.";
        setError(message);
        void notifyError("No se pudieron cargar los productos", message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [load]);

  const loadMore = async () => {
    if (loadingMore || !pagination) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const data = await load(nextPage);
      setProducts((current) => [...current, ...data.products]);
      setPagination(data.pagination);
      setPage(nextPage);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Intenta de nuevo.";
      void notifyError("No se pudieron cargar más productos", message);
    } finally {
      setLoadingMore(false);
    }
  };

  const hasMore = pagination ? page < pagination.total_pages : false;

  return (
    <>
      <InteriorHeader
        eyebrow={content?.first_text?.trim() || "TIENDA"}
        title={
          <EditorialTitle
            title={content?.title}
            fallback={
              <>
                Nuestras <em>tablas</em>
              </>
            }
          />
        }
        description={
          content?.subtitle?.trim() ||
          "Tablas listas para compartir, con ingredientes frescos y porciones para cada ocasión."
        }
      />
      <main className="product-page">
        <div className="product-toolbar">
          <span>
            {loading
              ? "Cargando productos..."
              : pagination
                ? `${pagination.total_count} productos`
                : ""}
          </span>
          <Link className="product-cart-link" href="/checkout/productos">
            Ver carrito
          </Link>
        </div>

        {loading ? (
          <p className="product-state" role="status">
            Cargando productos...
          </p>
        ) : error && products.length === 0 ? (
          <div className="product-state" role="alert">
            <p>No pudimos cargar los productos en este momento.</p>
          </div>
        ) : products.length === 0 ? (
          <div className="product-state">
            <p>Aún no hay productos disponibles. Vuelve pronto.</p>
          </div>
        ) : (
          <>
            <div className="product-grid">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            {hasMore && (
              <div className="product-more">
                <button type="button" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? "Cargando..." : "Cargar más"}
                </button>
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
