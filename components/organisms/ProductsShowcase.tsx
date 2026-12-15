"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProductCard } from "../molecules/ProductCard";
import { CardSkeletonGrid } from "../molecules/LoadingSkeletons";
import { Trazo } from "../atoms/Trazo";
import { api, type ProductItem } from "@/lib/api";

const SHOWCASE_SIZE = 4;

/**
 * Sección de productos de la landing. Muestra skeleton hasta que la API responde;
 * sin productos (o con error) no renderiza nada.
 */
export function ProductsShowcase() {
  const [products, setProducts] = useState<ProductItem[] | null>(null);

  useEffect(() => {
    let active = true;
    api
      .productsRandom(SHOWCASE_SIZE)
      .then((data) => {
        if (active) setProducts(data.products.slice(0, SHOWCASE_SIZE));
      })
      .catch(() => {
        if (active) setProducts([]);
      });
    return () => {
      active = false;
    };
  }, []);

  if (products === null) {
    return (
      <section className="section products-showcase" aria-busy="true">
        <CardSkeletonGrid count={SHOWCASE_SIZE} />
      </section>
    );
  }

  if (products.length === 0) return null;

  return (
    <section id="productos" className="section products-showcase trazo-host">
      <Trazo src="mano_verde.svg" place="right-top" />
      <Trazo src="pretzel_f.svg" place="left-bottom" />
      <Trazo src="mano_f.svg" place="right-bottom" />
      <div className="product-grid product-grid-landing">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
      <div className="product-showcase-cta">
        <Link className="button primary" href="/productos">
          Ver todos
        </Link>
      </div>
    </section>
  );
}
