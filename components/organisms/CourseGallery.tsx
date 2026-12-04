"use client";

import { useMemo, useState } from "react";
import { resolveAssetUrl, type Course } from "@/lib/api";
import { ImageLightbox, type LightboxImage } from "@/components/organisms/ImageLightbox";

type CourseGalleryProps = {
  course: Course;
};

export function CourseGallery({ course }: CourseGalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const images = useMemo<LightboxImage[]>(() => {
    const seen = new Set<string>();
    const result: LightboxImage[] = [];
    for (const source of [course.thumbnail_url, ...(course.images ?? [])]) {
      const resolved = resolveAssetUrl(source);
      if (!resolved || seen.has(resolved)) continue;
      seen.add(resolved);
      result.push({ src: resolved, alt: course.title });
    }
    return result;
  }, [course.thumbnail_url, course.images, course.title]);

  if (images.length === 0) {
    return (
      <div
        aria-hidden
        className="h-[300px] rounded-2xl bg-[#E8DFD2] md:h-[450px]"
      />
    );
  }

  const open = (nextIndex: number) => setOpenIndex(nextIndex);

  return (
    <>
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => open(0)}
          aria-label={`Ampliar imagen de ${course.title}`}
          className="group block h-[300px] w-full overflow-hidden rounded-2xl bg-[#E8DFD2] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0B23E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F2ED] md:h-[450px]"
        >
          <img
            src={images[0].src}
            alt={course.title}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
        </button>

        {images.length > 1 && (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5" aria-label="Galería de imágenes">
            {images.slice(1).map((image, galleryIndex) => {
              const imageIndex = galleryIndex + 1;
              return (
                <button
                  key={image.src}
                  type="button"
                  onClick={() => open(imageIndex)}
                  aria-label={`Ver imagen ${imageIndex + 1} de ${images.length}`}
                  className="aspect-square overflow-hidden rounded-xl bg-[#E8DFD2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0B23E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F2ED]"
                >
                  <img
                    src={image.src}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 ease-out hover:scale-105"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {openIndex !== null && (
        <ImageLightbox
          images={images}
          index={openIndex}
          onClose={() => setOpenIndex(null)}
          onIndexChange={setOpenIndex}
        />
      )}
    </>
  );
}
