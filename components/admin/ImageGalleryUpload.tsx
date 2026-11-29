"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { FileDropzone } from "./FileDropzone";
import { resolveAssetUrl } from "@/lib/api";

export const MAX_GALLERY_IMAGES = 20;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

type ImageGalleryUploadProps = {
  urls: string[];
  files: File[];
  onUrlsChange: (urls: string[]) => void;
  onFilesChange: (files: File[]) => void;
  disabled?: boolean;
};

export function ImageGalleryUpload({
  urls,
  files,
  onUrlsChange,
  onFilesChange,
  disabled = false,
}: ImageGalleryUploadProps) {
  const [previews, setPreviews] = useState<string[]>([]);
  const total = urls.length + files.length;
  const full = total >= MAX_GALLERY_IMAGES;

  useEffect(() => {
    const created = files.map((file) => URL.createObjectURL(file));
    setPreviews(created);
    return () => created.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const addFiles = (picked: File[]) =>
    onFilesChange([...files, ...picked].slice(0, Math.max(0, MAX_GALLERY_IMAGES - urls.length)));

  const items = [
    ...urls.map((url) => ({
      key: `url-${url}`,
      src: resolveAssetUrl(url),
      isNew: false,
      label: "Imagen guardada",
      remove: () => onUrlsChange(urls.filter((item) => item !== url)),
    })),
    ...files.map((file, index) => ({
      key: `file-${index}-${file.name}`,
      src: previews[index],
      isNew: true,
      label: file.name,
      remove: () => onFilesChange(files.filter((_, current) => current !== index)),
    })),
  ];

  return (
    <div className="flex flex-col gap-3">
      <FileDropzone
        label="Galería de imágenes del curso"
        accept={IMAGE_TYPES}
        acceptLabel="JPG, PNG, WEBP o GIF"
        maxSizeMB={5}
        multiple
        disabled={disabled || full}
        hint={`Hasta ${MAX_GALLERY_IMAGES} imágenes · máx. 5 MB c/u · ${total} de ${MAX_GALLERY_IMAGES}`}
        onFiles={addFiles}
      />
      {items.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {items.map((item, index) => (
            <li key={item.key} className="relative overflow-hidden rounded-md border border-border bg-card">
              {item.src && <img src={item.src} alt="" className="h-28 w-full object-cover" />}
              {item.isNew && (
                <span className="absolute left-1.5 top-1.5 rounded-sm bg-primary px-1.5 py-0.5 font-subtitle text-[10px] uppercase tracking-wide text-primary-foreground">
                  Nueva
                </span>
              )}
              <p className="truncate px-2 py-1.5 text-xs text-muted-foreground" title={item.label}>
                {index + 1}. {item.label}
              </p>
              <button
                type="button"
                onClick={item.remove}
                disabled={disabled}
                aria-label={`Quitar imagen ${index + 1}`}
                className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-md bg-destructive text-destructive-foreground shadow-sm transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
