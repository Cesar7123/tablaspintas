"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { api, ApiError, type ProductItem, type ProductPayload } from "@/lib/api";
import { confirmAction, notifyError, notifySuccess } from "@/lib/alerts";
import { formatMxn } from "@/components/molecules/ProductCard";
import { PageHeader } from "../PageHeader";
import { DataTable } from "../DataTable";
import { ImageUpload } from "../ImageUpload";
import { StatusBadge } from "../StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const PAGE_SIZE = 25;

const emptyForm = {
  title: "",
  description: "",
  price_mxn: "",
  servings_min: "2",
  servings_max: "4",
  ingredients: "",
  sort_order: "0",
  published: true,
};

type ProductForm = typeof emptyForm;

const errorText = (err: unknown, fallback: string) =>
  err instanceof ApiError || err instanceof Error ? err.message || fallback : fallback;

function buildQuery(page: number, term: string) {
  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (term) params.set("search", term);
  return params.toString();
}

/** Convierte el texto "a, b, c" en lista limpia para mostrar chips de vista previa. */
export function parseIngredients(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function validateForm(form: ProductForm, hasImage: boolean): string | null {
  if (!form.title.trim()) return "Escribe el título del producto.";
  if (!form.description.trim()) return "Escribe la descripción.";
  const price = Number(form.price_mxn);
  if (!form.price_mxn || Number.isNaN(price) || price <= 0) {
    return "El precio debe ser mayor a 0.";
  }
  const min = Number(form.servings_min);
  const max = Number(form.servings_max);
  if (!Number.isInteger(min) || min < 1) return "Las porciones mínimas deben ser al menos 1.";
  if (!Number.isInteger(max) || max < min) {
    return "Las porciones máximas deben ser iguales o mayores a las mínimas.";
  }
  if (parseIngredients(form.ingredients).length === 0) {
    return "Agrega al menos un ingrediente.";
  }
  if (!hasImage) return "Sube una imagen del producto.";
  return null;
}

export function ProductsPanel() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [currentImageUrl, setCurrentImageUrl] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .adminProducts(buildQuery(1, debouncedSearch))
      .then((data) => {
        if (!active) return;
        setProducts(data.products);
        setPage(data.pagination?.current_page ?? 1);
        setHasMore((data.pagination?.current_page ?? 1) < (data.pagination?.total_pages ?? 1));
      })
      .catch((err: unknown) => {
        if (!active) return;
        setProducts([]);
        setHasMore(false);
        void notifyError(
          "No se pudieron cargar los productos",
          errorText(err, "Intenta de nuevo."),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = page + 1;
      const data = await api.adminProducts(buildQuery(next, debouncedSearch));
      setProducts((current) => [...current, ...data.products]);
      setPage(next);
      setHasMore(next < (data.pagination?.total_pages ?? next));
    } catch (err) {
      void notifyError("No se pudieron cargar más productos", errorText(err, "Intenta de nuevo."));
    } finally {
      setLoadingMore(false);
    }
  };

  const setField = <K extends keyof ProductForm>(key: K, value: ProductForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setImageFile(null);
    setCurrentImageUrl("");
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openEdit = (product: ProductItem) => {
    setEditingId(product.id);
    setForm({
      title: product.title ?? "",
      description: product.description ?? "",
      price_mxn: String(product.price_mxn ?? ""),
      servings_min: String(product.servings_min ?? 1),
      servings_max: String(product.servings_max ?? 1),
      ingredients: (product.ingredients ?? []).join(", "),
      sort_order: String(product.sort_order ?? 0),
      published: Boolean(product.published),
    });
    setImageFile(null);
    setCurrentImageUrl(product.image_url ?? "");
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setImageFile(null);
    setCurrentImageUrl("");
  };

  const ingredientPreview = useMemo(() => parseIngredients(form.ingredients), [form.ingredients]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const hasImage = Boolean(imageFile || currentImageUrl);
    const problem = validateForm(form, hasImage);
    if (problem) {
      void notifyError("Revisa el producto", problem);
      return;
    }

    const payload: ProductPayload = {
      title: form.title.trim(),
      description: form.description.trim(),
      price_mxn: Number(form.price_mxn),
      servings_min: Number(form.servings_min),
      servings_max: Number(form.servings_max),
      ingredients: ingredientPreview.join(", "),
      sort_order: Number(form.sort_order) || 0,
      published: form.published,
    };

    const wasEditing = Boolean(editingId);
    setSaving(true);
    try {
      if (editingId) {
        await api.adminUpdateProduct(editingId, payload, imageFile);
      } else {
        await api.adminCreateProduct(payload, imageFile);
      }
      closeForm();
      void notifySuccess(wasEditing ? "Producto actualizado" : "Producto creado", payload.title);
      const refreshed = await api.adminProducts(buildQuery(1, debouncedSearch));
      setProducts(refreshed.products);
      setPage(refreshed.pagination?.current_page ?? 1);
      setHasMore(
        (refreshed.pagination?.current_page ?? 1) < (refreshed.pagination?.total_pages ?? 1),
      );
    } catch (err) {
      void notifyError(
        wasEditing ? "No se pudo guardar el producto" : "No se pudo crear el producto",
        errorText(err, "Intenta de nuevo."),
      );
    } finally {
      setSaving(false);
    }
  };

  const removeProduct = async (product: ProductItem) => {
    const confirmed = await confirmAction({
      title: "¿Eliminar el producto?",
      text: `«${product.title}» se eliminará del catálogo y no se puede deshacer.`,
      confirmText: "Sí, eliminar",
      danger: true,
    });
    if (!confirmed) return;
    setBusyId(product.id);
    try {
      await api.adminDeleteProduct(product.id);
      setProducts((current) => current.filter((item) => item.id !== product.id));
      if (editingId === product.id) closeForm();
      void notifySuccess("Producto eliminado", product.title);
    } catch (err) {
      void notifyError("No se pudo eliminar el producto", errorText(err, "Intenta de nuevo."));
    } finally {
      setBusyId(null);
    }
  };

  const rows = products.map((product) => [
    <div key="title" className="flex min-w-0 max-w-full flex-col">
      <strong className="truncate text-sm">{product.title}</strong>
      <span className="max-w-full whitespace-normal break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
        {product.description}
      </span>
    </div>,
    formatMxn(product.price_mxn),
    `${product.servings_min}–${product.servings_max} pers.`,
    <StatusBadge key="status" value={product.published ? "published" : "draft"} />,
    <div key="actions" className="flex flex-wrap gap-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => openEdit(product)}
        disabled={busyId === product.id || saving}
      >
        <Pencil aria-hidden="true" className="size-3.5" />
        Editar
      </Button>
      <Button
        type="button"
        size="sm"
        variant="destructive"
        onClick={() => removeProduct(product)}
        disabled={busyId === product.id || saving}
      >
        <Trash2 aria-hidden="true" className="size-3.5" />
        Eliminar
      </Button>
    </div>,
  ]);

  return (
    <>
      <PageHeader
        title="Productos"
        description="Administra las tablas del catálogo de productos. El precio se cobra según el valor guardado aquí."
      >
        <Button type="button" variant="brand" onClick={openCreate} disabled={saving}>
          <Plus aria-hidden="true" className="size-4" />
          Nuevo producto
        </Button>
      </PageHeader>

      {formOpen && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>{editingId ? "Editar producto" : "Nuevo producto"}</CardTitle>
            <CardDescription>
              Los ingredientes se separan por comas. Los productos no publicados no aparecen en el
              sitio.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-5 lg:grid-cols-2" noValidate>
              <div className="flex flex-col gap-2">
                <Label htmlFor="product-title">Título</Label>
                <Input
                  id="product-title"
                  value={form.title}
                  onChange={(event) => setField("title", event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="product-price">Precio MXN</Label>
                <Input
                  id="product-price"
                  type="number"
                  min={1}
                  step="0.01"
                  value={form.price_mxn}
                  onChange={(event) => setField("price_mxn", event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2 lg:col-span-2">
                <Label htmlFor="product-description">Descripción</Label>
                <Textarea
                  id="product-description"
                  rows={3}
                  value={form.description}
                  onChange={(event) => setField("description", event.target.value)}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="product-min">Pers. mín.</Label>
                  <Input
                    id="product-min"
                    type="number"
                    min={1}
                    value={form.servings_min}
                    onChange={(event) => setField("servings_min", event.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="product-max">Pers. máx.</Label>
                  <Input
                    id="product-max"
                    type="number"
                    min={1}
                    value={form.servings_max}
                    onChange={(event) => setField("servings_max", event.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="product-order">Orden</Label>
                  <Input
                    id="product-order"
                    type="number"
                    min={0}
                    value={form.sort_order}
                    onChange={(event) => setField("sort_order", event.target.value)}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 self-end text-sm">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(event) => setField("published", event.target.checked)}
                />
                Publicado en el sitio
              </label>

              <div className="flex flex-col gap-2 lg:col-span-2">
                <Label htmlFor="product-ingredients">Ingredientes (separados por comas)</Label>
                <Input
                  id="product-ingredients"
                  placeholder="Queso manchego, jamón serrano, uvas"
                  value={form.ingredients}
                  onChange={(event) => setField("ingredients", event.target.value)}
                />
                {ingredientPreview.length > 0 && (
                  <ul className="product-chips" aria-label="Vista previa de ingredientes">
                    {ingredientPreview.map((item, index) => (
                      <li key={`${item}-${index}`}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="lg:col-span-2">
                <ImageUpload
                  label="Imagen del producto"
                  currentUrl={currentImageUrl}
                  file={imageFile}
                  onFileChange={setImageFile}
                  onRemove={() => setImageFile(null)}
                  disabled={saving}
                />
              </div>

              <div className="flex gap-3 lg:col-span-2">
                <Button type="submit" variant="brand" disabled={saving}>
                  {saving ? "Guardando..." : editingId ? "Guardar cambios" : "Crear producto"}
                </Button>
                <Button type="button" variant="outline" onClick={closeForm} disabled={saving}>
                  <X aria-hidden="true" className="size-4" />
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Label htmlFor="product-search" className="sr-only">
          Buscar productos
        </Label>
        <Input
          id="product-search"
          className="max-w-sm"
          placeholder="Buscar productos..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <DataTable
        title="Catálogo"
        description="Productos publicados y borradores."
        columns={["Producto", "Precio", "Porciones", "Estado", "Acciones"]}
        rows={rows}
        loading={loading}
        emptyLabel="Aún no hay productos."
      />

      {hasMore && (
        <div className="mt-4 flex justify-center">
          <Button type="button" variant="outline" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? "Cargando..." : "Cargar más"}
          </Button>
        </div>
      )}
    </>
  );
}
