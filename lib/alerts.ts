"use client";

import Swal from "sweetalert2";

const brand = {
  background: "#fdfbf7",
  color: "#34221b",
  confirmButtonColor: "#c95513",
  cancelButtonColor: "#6f655e",
};

export function notifySuccess(title: string, text?: string) {
  return Swal.fire({
    ...brand,
    icon: "success",
    title,
    text,
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    showCloseButton: true,
    timer: 4000,
    timerProgressBar: true,
  });
}

export function notifyInfo(title: string, text?: string) {
  return Swal.fire({
    ...brand,
    icon: "info",
    title,
    text,
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    showCloseButton: true,
    timer: 4000,
    timerProgressBar: true,
  });
}

export function notifyError(title: string, text?: string, confirmButtonText = "Entendido") {
  return Swal.fire({
    ...brand,
    icon: "error",
    title,
    text,
    confirmButtonText,
  });
}

/** Muestra el folio del pedido antes de redirigir a WhatsApp (no se cierra al tocar fuera). */
export async function notifyOrderCreated(folio: string) {
  const result = await Swal.fire({
    ...brand,
    icon: "success",
    title: `Pedido ${folio} creado`,
    text: "Te llevamos a WhatsApp para confirmar tu pedido y el costo de envío con un asesor.",
    confirmButtonText: "Ir a WhatsApp",
    allowOutsideClick: false,
    allowEscapeKey: false,
  });
  return result.isConfirmed;
}

export async function confirmAction({
  title,
  text,
  confirmText,
  danger = false,
}: {
  title: string;
  text?: string;
  confirmText: string;
  danger?: boolean;
}) {
  const result = await Swal.fire({
    ...brand,
    icon: danger ? "warning" : "question",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: "Cancelar",
    confirmButtonColor: danger ? "#b53a43" : brand.confirmButtonColor,
    reverseButtons: true,
    focusCancel: true,
  });
  return result.isConfirmed;
}

export function showLoading(title: string) {
  return Swal.fire({
    ...brand,
    title,
    allowOutsideClick: false,
    allowEscapeKey: false,
    showConfirmButton: false,
    didOpen: () => Swal.showLoading(),
  });
}

export function closeAlert() {
  Swal.close();
}
