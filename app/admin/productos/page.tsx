import type { Metadata } from "next";
import { ProductsPanel } from "@/components/admin/panels/ProductsPanel";

export const metadata: Metadata = { title: "Productos · Admin | Tablas Pintas" };

export default function AdminProductsPage() {
  return <ProductsPanel />;
}
