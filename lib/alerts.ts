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
    timer: 3000,
    timerProgressBar: true,
  });
}

export function notifyError(title: string, text?: string) {
  return Swal.fire({
    ...brand,
    icon: "error",
    title,
    text,
    confirmButtonText: "Entendido",
  });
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
