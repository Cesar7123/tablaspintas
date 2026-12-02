"use client";

import { useEffect, useState } from "react";
import { api, ContactSubmission, ContactSubmissionStatus } from "@/lib/api";
import { PageHeader } from "../PageHeader";
import { DataTable } from "../DataTable";
import { StatusBadge } from "../StatusBadge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { notifyError } from "@/lib/alerts";

export function ContactPanel() {
  const [entries, setEntries] = useState<ContactSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setLoading(true);
    setLoadError("");
    api
      .adminContact("limit=50")
      .then((data) => setEntries(data.submissions))
      .catch((error: unknown) => {
        const message =
          error instanceof Error ? error.message : "No pudimos cargar las solicitudes de contacto.";
        setLoadError(message);
        void notifyError("No pudimos cargar las solicitudes de contacto", message);
      })
      .finally(() => setLoading(false));
  }, [reloadKey]);

  const updateStatus = async (id: string, status: ContactSubmissionStatus) => {
    const previous = entries;
    setEntries((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));
    try {
      await api.updateContact(id, status);
    } catch {
      setEntries(previous);
      void notifyError("No pudimos actualizar el estado", "Intenta de nuevo.");
    }
  };

  return (
    <>
      <PageHeader
        title="CRM contacto"
        description="Gestiona solicitudes y seguimiento comercial."
      />
      {loadError && (
        <div className="mb-4">
          <button
            type="button"
            className="rounded-md border border-border bg-background px-3 py-2 font-semibold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Reintentar
          </button>
        </div>
      )}
      <DataTable
        columns={["Nombre", "Email", "Asunto", "Estado", "Acción"]}
        loading={loading}
        emptyLabel={loadError ? "No hay datos para mostrar." : "Sin solicitudes de contacto."}
        rows={entries.map((item) => [
          <span key={`name-${item.id}`} className="font-semibold">
            {item.name}
          </span>,
          item.email,
          item.subject || "—",
          <StatusBadge key={`badge-${item.id}`} value={item.status || "new"} />,
          <Select
            key={`action-${item.id}`}
            value={item.status || "new"}
            onValueChange={(value) => void updateStatus(item.id, value as ContactSubmissionStatus)}
          >
            <SelectTrigger
              className="h-8 w-36 text-xs"
              aria-label={`Cambiar estado de ${item.name}`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="new">Nuevo</SelectItem>
              <SelectItem value="read">Leído</SelectItem>
              <SelectItem value="replied">Respondido</SelectItem>
              <SelectItem value="archived">Archivado</SelectItem>
            </SelectContent>
          </Select>,
        ])}
      />
    </>
  );
}
