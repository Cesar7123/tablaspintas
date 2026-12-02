"use client";

import { FormEvent, useEffect, useState } from "react";
import { Star } from "lucide-react";
import { isAdmin, useAuth } from "@/components/auth/AuthContext";
import { api, ApiError, CommentItem, CourseCommentsResponse } from "@/lib/api";
import { notifyError, notifySuccess } from "@/lib/alerts";

const PAGE_SIZE = 10;

type CourseCommentsProps = {
  courseId: string;
  initialCount?: number;
  hasPurchasedCourse: boolean;
  isCheckingEnrollment: boolean;
  enrollmentStatus?: "pending" | "active" | "completed" | "expired";
  enrollmentError?: string;
};

function isOwnComment(comment: CommentItem, userId?: string) {
  return Boolean(comment.is_own || (userId && comment.user_id === userId));
}

function hasMoreComments(response: CourseCommentsResponse, loadedCount: number, page: number) {
  if (response.pagination?.total_pages !== undefined) {
    return page < response.pagination.total_pages;
  }
  if (response.pagination?.total_count !== undefined) {
    return loadedCount < response.pagination.total_count;
  }
  return response.comments.length === PAGE_SIZE;
}

export function CourseComments({
  courseId,
  initialCount = 0,
  hasPurchasedCourse,
  isCheckingEnrollment,
  enrollmentStatus,
  enrollmentError,
}: CourseCommentsProps) {
  const { user, isLoading: isAuthLoading, isInitialized } = useAuth();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [averageRating, setAverageRating] = useState<number | null>(null);
  const [totalCount, setTotalCount] = useState(initialCount);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [rating, setRating] = useState(0);
  const [hasCommented, setHasCommented] = useState(false);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (!isInitialized || isAuthLoading) return;
    let cancelled = false;

    setIsLoading(true);
    setValidationError("");
    setComments([]);
    setPage(1);
    setHasCommented(false);

    api
      .comments(courseId, `page=1&limit=${PAGE_SIZE}&sort=recent`)
      .then((response) => {
        if (cancelled) return;
        setComments(response.comments);
        setAverageRating(response.average_rating ?? null);
        setTotalCount(response.pagination?.total_count ?? response.comments.length);
        setHasMore(hasMoreComments(response, response.comments.length, 1));
        setHasCommented(response.comments.some((item) => isOwnComment(item, user?.id)));
      })
      .catch(() => {
        if (!cancelled) {
          void notifyError("No pudimos cargar las opiniones", "Intenta de nuevo más tarde.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [courseId, isAuthLoading, isInitialized, user?.id]);

  async function loadMore() {
    if (isLoadingMore || !hasMore) return;
    const nextPage = page + 1;
    setIsLoadingMore(true);
    setValidationError("");
    try {
      const response = await api.comments(
        courseId,
        `page=${nextPage}&limit=${PAGE_SIZE}&sort=recent`,
      );
      setComments((current) => {
        const existingIds = new Set(current.map((item) => item.id));
        return [...current, ...response.comments.filter((item) => !existingIds.has(item.id))];
      });
      setPage(nextPage);
      setTotalCount(response.pagination?.total_count ?? totalCount);
      setHasMore(hasMoreComments(response, comments.length + response.comments.length, nextPage));
      if (response.comments.some((item) => isOwnComment(item, user?.id))) {
        setHasCommented(true);
      }
    } catch {
      void notifyError("No pudimos cargar más opiniones", "Intenta de nuevo.");
    } finally {
      setIsLoadingMore(false);
    }
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !hasPurchasedCourse || hasCommented || isSubmitting) return;

    const text = commentText.trim();
    if (
      text.length < 2 ||
      text.length > 5000 ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      setValidationError("Escribe tu opinión y selecciona una calificación del 1 al 5.");
      return;
    }

    setIsSubmitting(true);
    setValidationError("");
    try {
      const created = await api.addComment(courseId, { comment: text, rating });
      const newComment: CommentItem = {
        ...created,
        user_id: created.user_id ?? user.id,
        user_name: created.user_name || user.full_name,
      };
      setComments((current) => [newComment, ...current]);
      setTotalCount((current) => current + 1);
      setAverageRating((current) =>
        current === null || totalCount === 0
          ? rating
          : (current * totalCount + rating) / (totalCount + 1),
      );
      setHasCommented(true);
      setCommentText("");
      setRating(0);
      void notifySuccess("Tu opinión se publicó correctamente.");
    } catch (submissionError) {
      const apiError = submissionError as ApiError;
      if (apiError.status === 409) {
        setHasCommented(true);
        void notifyError("Ya publicaste una opinión", "Solo puedes opinar una vez por curso.");
      } else if (
        apiError.status === 400 &&
        /already|duplicate|ya existe|ya publicaste|único/i.test(apiError.message)
      ) {
        setHasCommented(true);
        void notifyError("Ya publicaste una opinión", "Solo puedes opinar una vez por curso.");
      } else if (apiError.status === 401) {
        void notifyError("Inicia sesión", "Inicia sesión para publicar una opinión.");
      } else if (apiError.status === 403) {
        void notifyError(
          "No puedes publicar una opinión",
          isAdmin(user)
            ? "Como administrador no puedes opinar sin tener la compra del curso."
            : "Solo pueden opinar quienes completaron la compra del curso.",
        );
      } else {
        void notifyError("No pudimos publicar tu opinión", apiError.message || "Intenta de nuevo.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="border-t border-[#DCD8CB] bg-[#F5F2ED] p-5 md:p-12">
      <div className="mx-auto max-w-5xl">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-brand text-3xl text-[#E57A3A]">Opiniones ({totalCount})</h2>
            <p className="mt-2 font-display text-sm text-[#8C5A32]">
              {averageRating !== null
                ? `${averageRating.toFixed(1)} de 5 · ${totalCount} opiniones`
                : "Experiencias de nuestra comunidad"}
            </p>
          </div>
          {averageRating !== null && (
            <span
              className="rounded-full bg-[#FBF7F0] px-4 py-2 font-display text-lg text-[#8C5A32]"
              aria-label={`Calificación promedio: ${averageRating.toFixed(1)} de 5`}
            >
              <span className="text-[#D99D2B]" aria-hidden="true">
                {"★".repeat(Math.round(averageRating))}
              </span>{" "}
              {averageRating.toFixed(1)}
            </span>
          )}
        </header>

        {isLoading ? (
          <p className="font-display text-[#8C5A32]" role="status">
            Cargando opiniones…
          </p>
        ) : comments.length ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {comments.map((item) => (
              <li key={item.id}>
                <blockquote className="h-full rounded-xl border border-[#E8DFD2] bg-[#FBF7F0] p-5">
                  <div
                    className="text-lg text-[#D99D2B]"
                    aria-label={`Calificación: ${item.rating ?? 0} de 5`}
                  >
                    {"★".repeat(item.rating || 0)}
                    <span className="text-[#DCD8CB]">
                      {"★".repeat(Math.max(0, 5 - (item.rating || 0)))}
                    </span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap leading-relaxed text-[#3D3530]">
                    “{item.comment}”
                  </p>
                  <footer className="mt-4 flex items-center gap-2 font-display text-sm text-[#8C5A32]">
                    <strong>{item.user_name}</strong>
                    {item.is_verified_purchase && (
                      <span className="rounded-full bg-[#E5ECD9] px-2 py-1 text-xs text-[#557440]">
                        Compra verificada
                      </span>
                    )}
                  </footer>
                </blockquote>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl bg-[#FBF7F0] p-5 font-display text-[#8C5A32]">
            Todavía no hay opiniones. Tu experiencia puede ser la primera.
          </p>
        )}

        {hasMore && !isLoading && (
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={loadMore}
              disabled={isLoadingMore}
              className="min-h-11 rounded-lg border border-[#8C5A32] px-5 py-2 font-display font-semibold text-[#8C5A32] transition-colors hover:bg-[#8C5A32] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A32] disabled:cursor-wait disabled:opacity-60"
            >
              {isLoadingMore ? "Cargando…" : "Cargar más opiniones"}
            </button>
          </div>
        )}

        <div className="mt-9 border-t border-[#DCD8CB] pt-7">
          <h3 className="font-subtitle text-2xl text-[#8C5A32]">Comparte tu experiencia</h3>
          {!isInitialized || isAuthLoading ? (
            <p className="mt-3 font-display text-[#8C5A32]" role="status">
              Verificando tu sesión…
            </p>
          ) : !user ? (
            <p className="mt-3 font-display text-[#8C5A32]">
              <a className="font-semibold underline" href="/login">
                Inicia sesión
              </a>{" "}
              para publicar una opinión.
            </p>
          ) : isCheckingEnrollment ? (
            <p className="mt-3 font-display text-[#8C5A32]" role="status">
              Verificando tu inscripción…
            </p>
          ) : enrollmentError ? null : !hasPurchasedCourse ? (
            <p className="mt-3 font-display text-[#8C5A32]">
              {isAdmin(user)
                ? "Como administrador no puedes opinar sin tener la compra del curso."
                : enrollmentStatus === "pending"
                  ? "Tu pago está pendiente. Completa la compra para publicar una opinión."
                  : enrollmentStatus === "expired"
                    ? "Esta inscripción expiró. No puedes publicar una opinión."
                    : "Solo quienes completaron la compra de este curso pueden publicar una opinión."}
            </p>
          ) : hasCommented ? (
            <p className="mt-3 font-display text-[#557440]" role="status">
              Ya compartiste tu opinión sobre este curso. Gracias por participar.
            </p>
          ) : (
            <form className="mt-4 grid gap-4" onSubmit={submitComment}>
              <fieldset className="grid gap-2">
                <legend className="font-display font-semibold">Calificación</legend>
                <div
                  className="flex items-center gap-1"
                  role="radiogroup"
                  aria-label="Calificación"
                >
                  {[1, 2, 3, 4, 5].map((value) => {
                    const inputId = `course-rating-${courseId}-${value}`;
                    return (
                      <span key={value} className="relative">
                        <input
                          id={inputId}
                          className="peer sr-only"
                          type="radio"
                          name={`course-rating-${courseId}`}
                          value={value}
                          checked={rating === value}
                          onChange={() => {
                            setRating(value);
                            setValidationError("");
                          }}
                          required
                        />
                        <label
                          htmlFor={inputId}
                          title={`${value} ${value === 1 ? "estrella" : "estrellas"}`}
                          className="flex size-12 cursor-pointer items-center justify-center rounded-md text-[#B8AA98] transition-colors hover:text-[#D99D2B] peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-[#8C5A32] peer-checked:text-[#D99D2B]"
                        >
                          <Star
                            size={30}
                            strokeWidth={1.8}
                            fill={rating >= value ? "currentColor" : "transparent"}
                            aria-hidden="true"
                          />
                          <span className="sr-only">
                            {value} {value === 1 ? "estrella" : "estrellas"}
                          </span>
                        </label>
                      </span>
                    );
                  })}
                </div>
                <p className="font-display text-sm text-[#6B6056]" aria-live="polite">
                  {rating
                    ? `${rating} de 5 estrellas seleccionadas`
                    : "Selecciona de 1 a 5 estrellas"}
                </p>
              </fieldset>
              <div className="grid gap-2">
                <label
                  htmlFor={`course-comment-${courseId}`}
                  className="font-display font-semibold"
                >
                  Tu opinión
                </label>
                <textarea
                  id={`course-comment-${courseId}`}
                  value={commentText}
                  onChange={(event) => {
                    setCommentText(event.target.value);
                    setValidationError("");
                  }}
                  aria-describedby={
                    validationError ? `course-comment-validation-${courseId}` : undefined
                  }
                  aria-invalid={Boolean(validationError)}
                  required
                  minLength={2}
                  rows={4}
                  maxLength={5000}
                  placeholder="¿Qué te pareció el curso?"
                  className="w-full rounded-lg border border-[#CFC6B8] bg-white p-3 text-[#3D3530] placeholder:text-[#887d71] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A32]"
                />
                <span className="text-right font-display text-xs text-[#6B6056]">
                  {commentText.length}/5000
                </span>
              </div>
              <button
                type="submit"
                disabled={isSubmitting || !commentText.trim() || rating < 1}
                className="min-h-12 w-fit rounded-lg bg-[#C94A46] px-6 py-3 font-display font-bold text-white transition-colors hover:bg-[#a83b38] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A32] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Publicando…" : "Publicar opinión"}
              </button>
            </form>
          )}
          {validationError && (
            <p
              id={`course-comment-validation-${courseId}`}
              className="mt-4 font-display text-sm text-[#A6322F]"
              role="alert"
            >
              {validationError}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
