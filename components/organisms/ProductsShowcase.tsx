"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EditorialTitle } from "../molecules/EditorialTitle";
import { SectionHeader } from "../molecules/SectionHeader";
import { ProductCard } from "../molecules/ProductCard";
import { api, type ProductItem } from "@/lib/api";
import { productsShowcaseCopy } from "@/lib/home-copy";

const SHOWCASE_SIZE = 4;

/**
 * Sección "Nuestras Tablas" de la landing. Se carga en cliente para no alterar el caché
 * de /content/home/landing. Sin productos no renderiza nada.
 */
export function ProductsShowcase() {
  const [products, setProducts] = useState<ProductItem[]>([]);

  useEffect(() => {
    let active = true;
    api
      .productsRandom(SHOWCASE_SIZE)
      .then((data) => {
        if (active) setProducts(data.products.slice(0, SHOWCASE_SIZE));
      })
      .catch(() => {
        // Sin productos en la landing si la API falla; el resto de la página sigue igual.
      });
    return () => {
      active = false;
    };
  }, []);

  if (products.length === 0) return null;

  const c = productsShowcaseCopy;
  return (
    <section id="productos" className="section products-showcase">
      <SectionHeader eyebrow={c.eyebrow} description={c.description}>
        <EditorialTitle title={c.title} />
      </SectionHeader>
      <div className="product-grid product-grid-landing">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
      <div className="product-showcase-cta">
        <Link className="button primary" href="/productos">
          {c.cta}
        </Link>
      </div>
    </section>
  );
}
