"use client";

import {
  normalizeHomeLanding,
  type HomeLandingData,
  type HomeLandingResponse,
} from "@/lib/home-landing";

const DEFAULT_API_URL =
  process.env.NODE_ENV === "production"
    ? "https://api.tablaspintas.com/v1"
    : "http://localhost:3000/v1";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL).replace(/\/+$/, "");

function apiRequestUrl(path: string) {
  if (/^https?:\/\//i.test(path)) {
    const url = new URL(path);
    const apiOrigin = new URL(API_URL).origin;
    if (url.origin !== apiOrigin) {
      throw new Error("Protected resource must use the configured API origin.");
    }
    return url.toString();
  }
  return `${API_URL}/${path.replace(/^\/+/, "")}`;
}

export function resolveAssetUrl(value?: string | null) {
  if (!value) return "";

  try {
    const apiOrigin = new URL(API_URL).origin;
    const url = new URL(value, `${apiOrigin}/`);
    if (!["http:", "https:", "blob:", "data:"].includes(url.protocol.toLowerCase())) return "";
    return url.toString();
  } catch {
    return "";
  }
}

export type ApiUser = {
  id: string;
  email: string;
  full_name: string;
  phone?: string | null;
  role: "user" | "admin";
  user_role?: 0 | 1;
  preferences?: UserPreferences;
  courses_bought?: number;
  courses_completed?: number;
  courses_pending?: number;
  created_at?: string;
};

export type UserPreferences = {
  class_reminder: boolean;
  novelties: boolean;
  email_notifications: boolean;
};

export type Course = {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  instructor_name: string;
  price_mxn: number;
  price_usd?: number;
  duration_days: number;
  thumbnail_url?: string;
  images?: string[];
  help_material_available?: boolean;
  certificate_layout?: CertificateLayout | null;
  course_content?: CourseModule[];
  whats_included?: { title: string; description: string }[];
  occupancy: number;
  google_meet_link?: string;
  google_drive_recorded_link?: string;
  date_of_transmission: string;
  published?: boolean;
  tags?: string[];
  average_rating?: number;
  total_comments?: number;
  comments?: CommentItem[];
};

export type CheckoutResponse = {
  checkout_url: string;
  checkout_session_id?: string;
  checkout_order_id?: string;
  expires_at?: string;
};

export type AdminCourse = Course & {
  help_material_url?: string;
  pdf_base_certificate?: string;
};

export type CourseModule = {
  title: string;
  description: string;
  duration_minutes?: number;
};

export type CertificatePoint = { x: number; y: number };

export type CertificateLayout = {
  page: number;
  name: CertificatePoint;
  signature: CertificatePoint;
  date: CertificatePoint;
};

export type CoursePayload = Partial<Course> & {
  tag_ids?: string[];
  images_keep?: string[];
  help_material_url?: string;
  pdf_base_certificate?: string;
};

export type UploadFiles = Record<string, File | File[] | null | undefined>;

export type Faq = {
  id: string;
  question: string;
  answer: string;
  position: number;
  published?: boolean;
};

export type CommentItem = {
  id: string;
  user_name: string;
  user_id?: string;
  is_own?: boolean;
  comment: string;
  rating?: number;
  is_verified_purchase?: boolean;
  created_at: string;
};

export type CourseCommentsResponse = {
  comments: CommentItem[];
  pagination?: {
    current_page: number;
    total_count: number;
    total_pages?: number;
  };
  average_rating?: number;
};

export type CmsHeroSlide = {
  id?: string;
  title?: string;
  hero_subtitle?: string;
  text?: string;
  has_buttons: boolean;
  button1_link?: string;
  button1_title?: string;
  button2_link?: string;
  button2_title?: string;
  image_url?: string;
  video_url?: string;
  sort_order?: number;
  /** Zero-based index into the `hero_slide_images` multipart file array. */
  image_upload_index?: number;
};

export type CmsAboutSection = {
  id?: string;
  title: string;
  subtitle: string;
  image_url?: string;
  sort_order?: number;
  /** Zero-based index into the `about_section_images` multipart file array. */
  image_upload_index?: number;
};

export type CmsSelectedComment = {
  id: string;
  user_name: string;
  comment: string;
  rating?: number;
  is_verified_purchase: boolean;
  course_id?: string;
  course_title?: string;
  created_at?: string;
};

export type SiteSettings = {
  slogan?: string;
  phone?: string;
  email?: string;
  address?: string;
  sociallinks?: { network: string; url: string }[];
};

export type CmsConceptVariant = "default" | "grid" | "editorial";

export type CmsPageKey = "home" | "courses" | "contact" | "products";

export type HomeSectionCopy = {
  eyebrow?: string;
  title?: string;
  description?: string;
};

export type HomeCoursesSection = HomeSectionCopy & {
  catalog_eyebrow?: string;
  catalog_title?: string;
  catalog_description?: string;
  catalog_button_title?: string;
};

export type HomeContactSection = HomeSectionCopy & {
  aside_title?: string;
  email?: string;
  location?: string;
};

export type HomeFooterSection = {
  slogan?: string;
  copyright?: string;
};

export type HomeSections = {
  about?: HomeSectionCopy;
  testimonials?: HomeSectionCopy;
  courses?: HomeCoursesSection;
  contact?: HomeContactSection;
  footer?: HomeFooterSection;
};

export type CmsPageContent = {
  page_key?: string;
  first_text?: string;
  title?: string;
  subtitle?: string;
  hero_image_url?: string;
  concept_variant?: CmsConceptVariant;
  marquee_labels?: string[];
  cta_title?: string;
  cta_link?: string;
  is_visible?: boolean;
  status?: "draft" | "published";
  published_at?: string;
  hero_slides?: CmsHeroSlide[];
  about_sections?: CmsAboutSection[];
  selected_comments?: CmsSelectedComment[];
  selected_comment_ids?: string[];
  home_sections?: HomeSections;
};

export type CmsContentPayload = Pick<
  CmsPageContent,
  | "first_text"
  | "title"
  | "subtitle"
  | "hero_image_url"
  | "concept_variant"
  | "marquee_labels"
  | "cta_title"
  | "cta_link"
  | "is_visible"
  | "status"
> & {
  hero_slides?: Omit<CmsHeroSlide, "id" | "sort_order">[];
  about_sections?: Omit<CmsAboutSection, "id" | "sort_order">[];
  selected_comment_ids?: string[];
  home_sections?: HomeSections;
  /** Backend re-rolls up to 3 random comments (rating >= 4) on Home save. */
  randomize_testimonials?: boolean;
};

export type Enrollment = Course & {
  course_id?: string;
  status: "pending" | "active" | "completed" | "expired";
  payment_status?: "pending" | "completed" | "failed" | "canceled" | "refunded";
  access_override?: "granted" | "revoked" | null;
  enrolled_at: string;
  access_until: string;
  attended_live_session: boolean;
  has_certificate: boolean;
};

export type AdminEnrollment = {
  id: string;
  user?: { id?: string; full_name?: string; email?: string } | null;
  user_name?: string | null;
  course?: { id?: string; title?: string } | null;
  course_id?: string | null;
  course_title?: string | null;
  payment_status?: string | null;
  access_status?: "pending" | "active" | "completed" | "expired" | "revoked" | "inactive" | null;
  access_override?: "granted" | "revoked" | null;
  access_until?: string | null;
  status?: string | null;
  amount_paid?: number | null;
  amount?: number | null;
  currency?: string | null;
  enrolled_at?: string | null;
  created_at?: string | null;
};

export type AdminPagination = {
  current_page: number;
  total_pages: number;
  total_count: number;
  limit?: number;
};

export type ContactSubmissionStatus = "new" | "read" | "replied" | "archived";

export type ContactSubmission = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  subject?: string | null;
  message: string;
  status: ContactSubmissionStatus;
  created_at?: string;
};

export type AdminContactResponse = {
  submissions: ContactSubmission[];
  pagination: {
    current_page: number;
    total_count: number;
  };
};

export type ContactResponse = {
  id: string;
  message: string;
  notification:
    | { sent: true; id?: string }
    | { sent: false; reason: "not_configured" | "delivery_failed" };
};

export type AdminEnrollmentsResponse = {
  enrollments: AdminEnrollment[];
  pagination: AdminPagination;
};

export type AdminEnrollmentsQuery = {
  page?: number;
  limit?: number;
  status?: "pending" | "completed" | "failed" | "canceled" | "refunded";
  course_id?: string;
  start_date?: string;
  end_date?: string;
};

export type AdminEnrollmentAccessAction = "grant" | "revoke" | "restore";

export type AdminEnrollmentAccessResponse = {
  id: string;
  payment_status: string;
  access_status: "pending" | "active" | "completed" | "expired" | "revoked" | "inactive";
  access_override: "granted" | "revoked" | null;
  access_until: string;
  message: string;
};

export type Certificate = {
  id: string;
  course_id?: string;
  course_title?: string;
  certificate_code: string;
  pdf_available?: boolean;
  issued_at: string;
};

export type ProductItem = {
  id: string;
  title: string;
  description: string;
  price_mxn: number;
  image_url: string | null;
  servings_min: number;
  servings_max: number;
  ingredients: string[];
  published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Pagination = {
  current_page: number;
  total_pages: number;
  total_count: number;
};

export type FulfillmentType = "pickup_branch" | "shipping_zmg" | "shipping_outside_zmg";

/** Solo {product_id, quantity}: el precio lo calcula el backend. */
export type OrderItemRequest = { product_id: string; quantity: number };

export type OrderRequest = {
  items: OrderItemRequest[];
  fulfillment_type: FulfillmentType;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  address?: string;
  notes?: string;
};

export type OrderResponse = {
  order_id: string;
  folio: string;
  status: "pending_whatsapp";
  subtotal_mxn: number;
  currency: "MXN";
  shipping_note?: string;
  whatsapp_url: string;
  whatsapp_message: string;
};

/** Campos del formulario admin; `ingredients` viaja como texto separado por comas. */
export type ProductPayload = {
  title?: string;
  description?: string;
  price_mxn?: number;
  servings_min?: number;
  servings_max?: number;
  ingredients?: string;
  published?: boolean;
  sort_order?: number;
};

export type ApiErrorShape = {
  error?: { code?: string; message?: string } | string;
  message?: string;
};

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export const ACCESS_TOKEN_STORAGE_KEY = "tablas-pintas-access-token";

function storedAccessToken() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

let accessToken: string | null = storedAccessToken();
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  } catch {
    // Session storage can be unavailable in privacy-restricted browsers.
  }
}

export function getAccessToken() {
  return accessToken;
}

function filenameFromDisposition(disposition: string, fallback: string) {
  const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded);
    } catch {
      return fallback;
    }
  }
  return disposition.match(/filename="?([^";]+)"?/i)?.[1] ?? fallback;
}

export async function fetchProtectedFile(path: string, fallbackName = "documento.pdf") {
  const request = (token: string | null) =>
    fetch(apiRequestUrl(path), {
      method: "GET",
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });

  const initialToken = getAccessToken();
  let response = await request(initialToken);
  if (response.status === 401) {
    const token = await refreshAccessToken(initialToken);
    if (token) response = await request(token);
  }
  if (!response.ok) {
    throw new ApiError(`Protected file request failed (${response.status})`, response.status);
  }

  const filename = filenameFromDisposition(
    response.headers.get("content-disposition") ?? "",
    fallbackName,
  );
  const blob = await response.blob();
  return new File([blob], filename, { type: blob.type || "application/pdf" });
}

export async function downloadProtectedFile(path: string, fallbackName = "documento.pdf") {
  const file = await fetchProtectedFile(path, fallbackName);
  const objectUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function csrfToken() {
  if (typeof document === "undefined") return "";
  return document.cookie.match(/(?:^|; )csrf_token=([^;]+)/)?.[1] ?? "";
}

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let body: T & ApiErrorShape;
  try {
    body = text ? JSON.parse(text) : ({} as T & ApiErrorShape);
  } catch {
    body = {} as T & ApiErrorShape;
  }
  if (!response.ok) {
    const rawError = typeof body.error === "string" ? body.error : body.error?.message || body.message;
    const error = Array.isArray(rawError) ? rawError.join(", ") : rawError;
    throw new ApiError(
      error || `Request failed (${response.status})`,
      response.status,
      typeof body.error === "object" ? body.error.code : undefined,
    );
  }
  return body as T;
}

async function refreshAccessToken(failedToken: string | null = accessToken) {
  const performRefresh = async (): Promise<string | null> => {
    const stored = storedAccessToken();
    if (stored && stored !== failedToken) {
      setAccessToken(stored);
      return stored;
    }
    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { "X-CSRF-Token": csrfToken() },
      });
      if (!response.ok) {
        if (response.status === 401) {
          const latest = storedAccessToken();
          if (latest && latest !== failedToken) {
            setAccessToken(latest);
            return latest;
          }
          setAccessToken(null);
        }
        return null;
      }
      const data = await parseResponse<{ access_token: string }>(response);
      setAccessToken(data.access_token);
      return data.access_token;
    } catch {
      return null;
    }
  };

  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    return navigator.locks.request("tp-auth-refresh", performRefresh).catch(() => null);
  }

  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const tokenUsed = accessToken;
  if (tokenUsed) headers.set("Authorization", `Bearer ${tokenUsed}`);
  const response = await fetch(apiRequestUrl(path), {
    ...options,
    credentials: "include",
    headers,
  });
  if (response.status === 401 && retry && !path.includes("/auth/refresh")) {
    const token = await refreshAccessToken(tokenUsed);
    if (token) return apiFetch<T>(path, options, false);
  }
  return parseResponse<T>(response);
}

function requestBody(fields: Record<string, unknown>, files: UploadFiles = {}): string | FormData {
  const withFiles = Object.entries(files).filter(([, value]) =>
    Array.isArray(value) ? value.length > 0 : Boolean(value),
  );
  if (!withFiles.length) return JSON.stringify(fields);
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    body.append(key, typeof value === "string" ? value : JSON.stringify(value));
  }
  for (const [key, value] of withFiles) {
    const list = Array.isArray(value) ? value : value ? [value] : [];
    for (const file of list) body.append(key, file);
  }
  return body;
}

/**
 * Multipart para productos: el backend admin exige multipart siempre (también sin imagen),
 * así que se construye FormData directamente. Nunca se fija Content-Type a mano.
 */
function productFormData(fields: ProductPayload, image?: File | null): FormData {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    body.append(key, String(value));
  }
  if (image) body.append("image", image);
  return body;
}

const HOME_LANDING_CACHE_TTL_MS = 5 * 60 * 1000;
let homeLandingCache: { data: HomeLandingData; fetchedAt: number } | null = null;
let homeLandingRequest: Promise<HomeLandingData> | null = null;

export function invalidateHomeLandingCache() {
  homeLandingCache = null;
}

async function getHomeLanding(options: { force?: boolean } = {}): Promise<HomeLandingData> {
  if (
    !options.force &&
    homeLandingCache &&
    Date.now() - homeLandingCache.fetchedAt < HOME_LANDING_CACHE_TTL_MS
  ) {
    return homeLandingCache.data;
  }
  if (homeLandingRequest) return homeLandingRequest;

  homeLandingRequest = apiFetch<HomeLandingResponse>("/content/home/landing")
    .then((response) => {
      const data = normalizeHomeLanding(response);
      homeLandingCache = { data, fetchedAt: Date.now() };
      return data;
    })
    .finally(() => {
      homeLandingRequest = null;
    });

  return homeLandingRequest;
}

export const api = {
  health: () => apiFetch<{ message: string }>("/health", { method: "GET" }),
  csrf: () => apiFetch<{ csrf_token?: string }>("/auth/csrf", { method: "POST" }),
  login: (body: { email: string; password: string }) =>
    apiFetch<{ user: ApiUser; access_token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  register: (body: { email: string; full_name: string; password: string; phone?: string }) =>
    apiFetch<{ user: ApiUser; access_token: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  logout: () =>
    apiFetch<{ message: string }>("/auth/logout", {
      method: "POST",
      headers: { "X-CSRF-Token": csrfToken() },
    }),
  me: () => apiFetch<ApiUser>("/users/me"),
  updateMe: (
    body: Partial<Pick<ApiUser, "full_name" | "phone">> & { preferences?: UserPreferences },
  ) => apiFetch<ApiUser>("/users/me", { method: "PUT", body: JSON.stringify(body) }),
  changePassword: (body: { current_password: string; new_password: string }) =>
    apiFetch<{ message: string; must_login_again: boolean }>("/users/me/change-password", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteMe: (current_password: string) =>
    apiFetch<void>("/users/me", { method: "DELETE", body: JSON.stringify({ current_password }) }),
  exportMe: () => apiFetch<unknown>("/users/me/export"),
  courses: (query = "") =>
    apiFetch<{
      courses: Course[];
      pagination?: { total_count: number; current_page: number; total_pages: number };
    }>(`/courses${query ? `?${query}` : ""}`),
  course: (id: string) => apiFetch<Course>(`/courses/${id}`),
  comments: (id: string, query = "") =>
    apiFetch<CourseCommentsResponse>(`/courses/${id}/comments${query ? `?${query}` : ""}`),
  addComment: (id: string, body: { comment: string; rating: number }) =>
    apiFetch<CommentItem>(`/courses/${id}/comments`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  tags: () => apiFetch<{ tags: { id: string; title: string; slug?: string }[] }>("/tags"),
  myCourses: (query = "") =>
    apiFetch<{ courses: Enrollment[]; pagination?: { total_count: number } }>(
      `/users/me/courses${query ? `?${query}` : ""}`,
    ),
  certificates: () =>
    apiFetch<{ certificates: Certificate[]; total: number }>("/users/me/certificates"),
  checkout: (body: { course_id: string; currency: string; provider: "stripe" | "paypal" }) =>
    apiFetch<CheckoutResponse>("/enrollments/checkout", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  // Public CMS read: published content only.
  content: (page: CmsPageKey) => apiFetch<CmsPageContent>(`/content/${page}`),
  // Protected admin CMS read: returns drafts too. Requires the backend
  // `GET /v1/admin/content/:pageKey` route (admin JWT); see contract note in
  // FRONTEND_INTEGRATION.md. The public `content` route stays the fallback for
  // environments where that route has not shipped yet.
  adminContent: (page: CmsPageKey) => apiFetch<CmsPageContent>(`/admin/content/${page}`),
  // Load content for the admin editor: prefer the protected admin route so
  // unpublished drafts render, then fall back to the published public route.
  contentForEdit: async (page: CmsPageKey): Promise<CmsPageContent> => {
    try {
      return await api.adminContent(page);
    } catch (error) {
      const status = error instanceof ApiError ? error.status : undefined;
      if (status !== 404 && status !== 403 && status !== 405) throw error;
      return await api.content(page);
    }
  },
  homeLanding: (options?: { force?: boolean }) => getHomeLanding(options),
  settings: () => apiFetch<SiteSettings>("/site-settings"),
  contact: (body: {
    name: string;
    email: string;
    phone?: string;
    subject?: string;
    message: string;
  }) => apiFetch<ContactResponse>("/contact", { method: "POST", body: JSON.stringify(body) }),
  adminAnalytics: () => apiFetch<Record<string, any>>("/admin/analytics"),
  adminUsers: (query = "") =>
    apiFetch<{ users: ApiUser[]; pagination?: any }>(`/admin/users${query ? `?${query}` : ""}`),
  adminEnrollments: (query: string | AdminEnrollmentsQuery = "") => {
    const search =
      typeof query === "string"
        ? query
        : new URLSearchParams(
            Object.entries(query).reduce<Record<string, string>>((params, [key, value]) => {
              if (value !== undefined && value !== "") params[key] = String(value);
              return params;
            }, {}),
          ).toString();
    return apiFetch<AdminEnrollmentsResponse>(`/admin/enrollments${search ? `?${search}` : ""}`);
  },
  updateEnrollmentAccess: (
    id: string,
    body: { action: AdminEnrollmentAccessAction; reason: string },
  ) =>
    apiFetch<AdminEnrollmentAccessResponse>(`/admin/enrollments/${id}/access`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  adminContact: (query = "") =>
    apiFetch<AdminContactResponse>(`/admin/contact${query ? `?${query}` : ""}`),
  updateContact: (id: string, status: ContactSubmissionStatus) =>
    apiFetch<void>(`/admin/contact/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
  adminCourse: (id: string) => apiFetch<AdminCourse>(`/admin/courses/${id}`),
  adminCourses: (query = "") =>
    apiFetch<{
      courses: Course[];
      pagination?: { total_count: number; current_page: number; total_pages: number };
    }>(`/admin/courses${query ? `?${query}` : ""}`),
  createCourse: (body: CoursePayload, files: UploadFiles = {}) =>
    apiFetch<Course>("/courses", { method: "POST", body: requestBody(body, files) }),
  updateCourse: (id: string, body: CoursePayload, files: UploadFiles = {}) =>
    apiFetch<Course>(`/courses/${id}`, { method: "PUT", body: requestBody(body, files) }),
  deleteCourse: (id: string) => apiFetch<void>(`/courses/${id}`, { method: "DELETE" }),
  products: (query = "") =>
    apiFetch<{ products: ProductItem[]; pagination: Pagination }>(
      `/products${query ? `?${query}` : ""}`,
    ),
  // Sin caché: cada visita de la landing muestra una selección distinta.
  productsRandom: (limit = 4) =>
    apiFetch<{ products: ProductItem[] }>(`/products/random?limit=${limit}`, {
      method: "GET",
      cache: "no-store",
    }),
  product: (id: string) => apiFetch<ProductItem>(`/products/${encodeURIComponent(id)}`),
  createOrder: (body: OrderRequest) =>
    apiFetch<OrderResponse>("/orders", { method: "POST", body: JSON.stringify(body) }),
  adminProducts: (query = "") =>
    apiFetch<{ products: ProductItem[]; pagination: Pagination }>(
      `/admin/products${query ? `?${query}` : ""}`,
    ),
  adminCreateProduct: (body: ProductPayload, image?: File | null) =>
    apiFetch<ProductItem>("/admin/products", {
      method: "POST",
      body: productFormData(body, image),
    }),
  adminUpdateProduct: (id: string, body: ProductPayload, image?: File | null) =>
    apiFetch<ProductItem>(`/admin/products/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: productFormData(body, image),
    }),
  adminDeleteProduct: (id: string) =>
    apiFetch<void>(`/admin/products/${encodeURIComponent(id)}`, { method: "DELETE" }),
  faqs: () => apiFetch<{ faqs: Faq[] }>("/faqs"),
  adminFaqs: () => apiFetch<{ faqs: Faq[] }>("/admin/faqs"),
  createFaq: (body: Omit<Faq, "id">) =>
    apiFetch<Faq>("/admin/faqs", { method: "POST", body: JSON.stringify(body) }),
  updateFaq: (id: string, body: Partial<Omit<Faq, "id">>) =>
    apiFetch<Faq>(`/admin/faqs/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteFaq: (id: string) => apiFetch<void>(`/admin/faqs/${id}`, { method: "DELETE" }),
  updateContent: async (
    page: CmsPageKey,
    body: CmsContentPayload,
    files: UploadFiles = {},
  ) => {
    const result = await apiFetch<CmsPageContent>(`/admin/content/${page}`, {
      method: "PUT",
      body: requestBody(body, files),
    });
    if (page === "home") invalidateHomeLandingCache();
    return result;
  },
  updateSettings: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/admin/site-settings", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
};
