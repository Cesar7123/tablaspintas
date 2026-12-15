# Tablas Pintas — Frontend Integration Guide

Use this document to connect the Next.js/React frontend to the NestJS backend at `https://api.tablaspintas.com/v1`.

---

## Table of Contents

1. [Base URL & Versioning](#base-url--versioning)
2. [Authentication Strategy](#authentication-strategy)
3. [CSRF Protection](#csrf-protection)
4. [CORS & Cookies](#cors--cookies)
5. [Error Response Shape](#error-response-shape)
6. [Roles](#roles)
7. [Endpoints](#endpoints)
   - [Auth](#auth)
   - [Users](#users)
   - [Courses](#courses)
   - [CMS](#cms)
   - [Contact](#contact)
   - [Products](#products)
   - [Orders](#orders)
   - [Payments](#payments)
   - [Admin](#admin)
   - [Certificates](#certificates)
8. [Webhooks](#webhooks)
9. [Email Templates](#email-templates)
10. [CMS Data Model for UI](#cms-data-model-for-ui)
11. [Common Frontend Patterns](#common-frontend-patterns)

---

## Base URL & Versioning

```text
Production:  https://api.tablaspintas.com/v1
Local:       http://localhost:3000/v1
```

All endpoints are prefixed with `/v1`.

---

## Authentication Strategy

- **Access token**: short-lived JWT (1 hour). Store in memory only (e.g. React Context/Zustand). Send as `Authorization: Bearer <token>`.
- **Refresh token**: long-lived (30 days), stored in `HttpOnly` cookie named `refresh_token` scoped to `/v1/auth`. Do not read it from JavaScript.
- On 401, call `POST /v1/auth/refresh` with `credentials: 'include'` and `X-CSRF-Token` header to obtain a new access token.
- On logout, call `POST /v1/auth/logout` with the same CSRF header.

### Role checks

The JWT payload contains:

```json
{
  "sub": "user-uuid",
  "email": "user@example.com",
  "role": "user",
  "type": "access"
}
```

There is also a numeric `user_role` field in user responses:

- `0` = normal user
- `1` = admin

---

## CSRF Protection

Only two endpoints require a CSRF token because they use the refresh cookie:

- `POST /v1/auth/refresh`
- `POST /v1/auth/logout`

Flow:

1. Login/Register sets a non-HttpOnly `csrf_token` cookie (path `/v1`).
2. Read that cookie in JS.
3. Send it as header `X-CSRF-Token` on refresh/logout.
4. Refresh returns a new `csrf_token` cookie; update your stored value.

Example:

```ts
const csrf = document.cookie.match(/csrf_token=([^;]+)/)?.[1];

await fetch("/v1/auth/refresh", {
  method: "POST",
  credentials: "include",
  headers: { "X-CSRF-Token": csrf ?? "" },
});
```

Bearer-token endpoints do **not** need CSRF.

---

## CORS & Cookies

- Production allowed origin: `https://tablaspintas.com`
- Local allowed origins: `http://localhost:3000`, `http://localhost:3001`
- Always send `credentials: 'include'` for auth routes so cookies are transmitted.

---

## Error Response Shape

```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Course not found",
    "status": 404,
    "timestamp": "2026-09-09T14:20:00.000Z",
    "request_id": "req_abc123xyz",
    "path": "/v1/courses/123"
  }
}
```

Common codes: `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `RESOURCE_NOT_FOUND`, `CONFLICT`, `TOO_MANY_REQUESTS`, `INTERNAL_SERVER_ERROR`.

---

## Roles

| role    | user_role | description                                        |
| ------- | --------- | -------------------------------------------------- |
| `user`  | `0`       | Default registered user                            |
| `admin` | `1`       | Can manage courses, CMS, enrollments, certificates |

Admin creation is done via script or SQL, never through public registration.

---

## Endpoints

### Auth

#### `POST /v1/auth/csrf`

Public. Returns/sets the CSRF token needed for refresh/logout.

**Response:**

```json
{
  "csrf_token_required": true,
  "csrf_token": "..."
}
```

#### `POST /v1/auth/register`

Public. Creates a normal user.

**Body:**

```json
{
  "email": "usuario@ejemplo.com",
  "full_name": "María García",
  "password": "SeguroPassword123!",
  "phone": "+52 612 123 4567"
}
```

Password rules: 12-128 chars, at least one uppercase, one lowercase, one number, one special character.

**Response (201):**

```json
{
  "user": {
    "id": "uuid",
    "email": "usuario@ejemplo.com",
    "full_name": "María García",
    "role": "user",
    "user_role": 0,
    "created_at": "2026-09-09T..."
  },
  "access_token": "...",
  "token_type": "Bearer",
  "expires_in": 3600
}
```

Also sets `refresh_token` and `csrf_token` cookies.

#### `POST /v1/auth/login`

Public.

**Body:**

```json
{
  "email": "usuario@ejemplo.com",
  "password": "SeguroPassword123!"
}
```

**Response (200):** same shape as register.

#### `POST /v1/auth/refresh`

Public but requires valid refresh cookie + `X-CSRF-Token` header.

**Response (200):**

```json
{
  "access_token": "...",
  "token_type": "Bearer",
  "expires_in": 3600
}
```

#### `POST /v1/auth/logout`

Requires JWT + refresh cookie + `X-CSRF-Token` header.

**Response (200):**

```json
{ "message": "Logged out successfully" }
```

#### `POST /v1/auth/forgot-password`

Public.

**Body:** `{ "email": "..." }`

**Response:** `{ "message": "If the email exists, password reset instructions were sent" }`

#### `POST /v1/auth/reset-password`

Public.

**Body:**

```json
{
  "token": "reset-token-from-email",
  "new_password": "NuevaPassword123!"
}
```

**Response:** `{ "message": "Password reset successfully", "must_login_again": true }`

---

### Users

All require `Authorization: Bearer <token>`.

#### `GET /v1/users/me`

Returns current user profile.

**Response:**

```json
{
  "id": "uuid",
  "email": "...",
  "full_name": "...",
  "phone": "...",
  "role": "user",
  "user_role": 0,
  "preferences": {
    "class_reminder": true,
    "novelties": true,
    "email_notifications": true
  },
  "courses_bought": 3,
  "courses_completed": 1,
  "courses_pending": 2,
  "last_login_at": "2026-09-09T...",
  "created_at": "2026-09-09T...",
  "updated_at": "2026-09-09T..."
}
```

#### `GET /v1/users/me/courses`

Query params: `page`, `limit`, `status` (`pending`, `active`, `completed`, `expired`). `pending`
means payment has not been confirmed. An admin can separately grant manual access; then this
endpoint returns `status: "active"` while payment remains pending.

**Response:**

```json
{
  "courses": [
    {
      "id": "uuid",
      "title": "Charcutería Básica",
      "instructor_name": "Chef María",
      "status": "active",
      "payment_status": "pending",
      "access_override": "granted",
      "thumbnail_url": "...",
      "enrolled_at": "...",
      "access_until": "...",
      "date_of_transmission": "...",
      "attended_live_session": false,
      "has_certificate": false
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 1,
    "total_count": 3
  }
}
```

#### `GET /v1/users/me/certificates`

**Response:**

```json
{
  "certificates": [
    {
      "id": "uuid",
      "course_id": "uuid",
      "course_title": "...",
      "certificate_code": "CERT-2026-000001",
      "pdf_url": "...",
      "issued_at": "..."
    }
  ],
  "total": 1
}
```

#### `PUT /v1/users/me`

**Body:**

```json
{
  "full_name": "María Actualizada",
  "phone": "+52 612 987 6543",
  "preferences": {
    "class_reminder": false,
    "novelties": true,
    "email_notifications": true
  }
}
```

#### `POST /v1/users/me/change-password`

**Body:**

```json
{
  "current_password": "ActualPassword123!",
  "new_password": "NuevaPassword123!"
}
```

**Response:** `{ "message": "Password changed successfully", "must_login_again": true }`

#### `GET /v1/users/me/export`

Returns the user's full data for GDPR/ARCO export.

#### `DELETE /v1/users/me`

Requires current password.

**Body:** `{ "current_password": "..." }`

---

### Courses

#### `GET /v1/courses`

Public.

Query params: `page`, `limit`, `search`, `tags` (comma-separated IDs), `sort` (`newest`, `oldest`, `price_asc`, `price_desc`).

**Response:**

```json
{
  "courses": [
    {
      "id": "uuid",
      "title": "...",
      "subtitle": "...",
      "instructor_name": "...",
      "price_mxn": 1500,
      "price_usd": 89.99,
      "duration_days": 30,
      "thumbnail_url": "...",
      "occupancy": 50,
      "date_of_transmission": "...",
      "tags": ["Principiante", "Charcuterie"],
      "average_rating": 4.8,
      "total_comments": 5
    }
  ],
  "pagination": { "current_page": 1, "total_pages": 5, "total_count": 48 }
}
```

#### `GET /v1/courses/:id`

Public.

**Response includes:** full description, images, `course_content`, `whats_included`, `google_meet_link` (opcional, `null` si no configurado), comments preview, tags, average rating.

#### `POST /v1/courses`

Admin only.

**Body:**

```json
{
  "title": "Charcutería Avanzada",
  "subtitle": "Técnicas profesionales",
  "description": "Curso avanzado...",
  "instructor_name": "Chef Juan",
  "price_mxn": 2500,
  "price_usd": 149.99,
  "duration_days": 45,
  "thumbnail_url": "https://...",
  "images": ["https://..."],
  "images_keep": ["https://..."],
  "course_content": [{ "title": "Módulo 1", "description": "Intro" }],
  "whats_included": [{ "title": "Certificado", "description": "Certificado profesional" }],
  "occupancy": 15,
  "pdf_base_certificate": "https://...",
  "pdf_sign_position": "bottom_right",
  "google_meet_link": "https://meet.google.com/xxx-xxx-xxx",
  "google_drive_recorded_link": "https://drive.google.com/...",
  "date_of_transmission": "2026-10-15T19:00:00.000Z",
  "published": false,
  "tag_ids": ["tag-id-1"]
}
```

`google_meet_link` y `google_drive_recorded_link` son **opcionales**: envía la URL o, para quitarla, vacío (`""`) o `null`.

`images_keep` (opcional, `string[]`) es la galería final conservada (solo URLs guardadas). Si se envía, es autoritativo: la galería final = `images_keep` + URLs de los archivos nuevos subidos en `images` (multipart). Si no se envía `images_keep` ni archivos nuevos, la galería no cambia. Enviar `[]` conserva solo las imágenes nuevas (o deja la galería vacía si no hay archivos). En multipart se envía como texto JSON (string), igual que `course_content`.

#### `PUT /v1/courses/:id`

Admin only. Same body as create but all fields optional, including `images_keep` (`string[]`) with the same semantics described above.

#### `DELETE /v1/courses/:id`

Admin only. Soft-deletes (archives) the course.

#### `POST /v1/courses/:id/comments`

Authenticated. User must have a completed enrollment for this course.

**Body:**

```json
{
  "comment": "Excelente curso, muy completo",
  "rating": 5
}
```

#### `GET /v1/courses/:id/comments`

Public.

Query params: `page`, `limit`, `sort` (`recent`, `helpful`, `rating_high`, `rating_low`).

**Response:**

```json
{
  "comments": [...],
  "pagination": { "current_page": 1, "total_count": 12 },
  "average_rating": 4.7
}
```

#### `GET /v1/tags`

Public. Query param `search`.

#### `POST /v1/tags`

Admin only. Body `{ "title": "Principiante" }`.

---

### CMS

Pages are managed by key: `home`, `courses`, and `products` (`contact` remains accepted
by the content endpoints). Contact is no longer offered as a
CMS page selector in the admin panel; the public Contact block/form and the
`POST /v1/contact` / `GET /v1/admin/contact` APIs remain intact.

CMS content routes accept the `pageKey` enum `home`, `courses`, `contact`, `products`.
The `products` page uses the same shape as `courses` (hero image, eyebrow, title,
subtitle, and concept variant).

Each page can carry an optional `home_sections` object with editorial copy for
every visible landing section, and an optional `concept_variant` (`default`,
`grid`, `editorial`) that applies to the Home, Courses, and Products heroes.

#### `GET /v1/content/:pageKey`

Public. Returns the published page content. `pageKey`: `home` | `courses` | `contact` | `products`.

**Home response example:**

```json
{
  "page_key": "home",
  "first_text": "Conoce Tablas Pintas",
  "title": "Cursos que inspiran",
  "subtitle": "...",
  "hero_image_url": "...",
  "concept_variant": "default",
  "marquee_labels": ["Composición visual", "Cursos en vivo", "Certificados"],
  "cta_title": "Ver catálogo",
  "cta_link": "/cursos",
  "is_visible": true,
  "status": "published",
  "published_at": "...",
  "hero_slides": [
    {
      "id": "uuid",
      "title": "Bienvenidos",
      "hero_subtitle": "...",
      "text": "...",
      "has_buttons": true,
      "button1_link": "/cursos",
      "button1_title": "Ver cursos",
      "button2_link": "/contacto",
      "button2_title": "Contactar",
      "image_url": "...",
      "video_url": null,
      "sort_order": 0
    }
  ],
  "about_sections": [
    {
      "id": "uuid",
      "title": "Nuestra experiencia",
      "subtitle": "Aprende con profesionales.",
      "image_url": "...",
      "sort_order": 0
    }
  ],
  "selected_comments": [
    {
      "id": "uuid",
      "user_name": "María García",
      "comment": "Excelente curso",
      "rating": 5,
      "is_verified_purchase": true,
      "course_id": "uuid",
      "course_title": "Charcutería Básica",
      "created_at": "..."
    }
  ],
  "home_sections": {
    "about": {
      "eyebrow": "Nuestro concepto",
      "title": "Tres pilares del\narte culinario",
      "description": "..."
    },
    "testimonials": { "eyebrow": "Testimonios", "title": "Lo que dicen nuestros\nalumnos" },
    "courses": {
      "eyebrow": "Próximas fechas",
      "title": "Cursos\nen vivo",
      "description": "...",
      "catalog_eyebrow": "TP / CATÁLOGO",
      "catalog_title": "Encuentra tu próxima mesa de inspiración.",
      "catalog_description": "...",
      "catalog_button_title": "Explorar catálogo"
    },
    "contact": {
      "eyebrow": "Contáctanos",
      "title": "¿Listo para crear tu\nobra maestra?",
      "description": "...",
      "aside_title": "Hagamos algo\ndelicioso\njuntos.",
      "email": "hola@tablaspintas.mx",
      "location": "Ciudad de México · México"
    },
    "footer": {
      "slogan": "El arte de presentar alimentos.",
      "copyright": "© 2020—2026 Tablas Pintas"
    }
  }
}
```

In `home_sections`, `title` strings use `\n` to split lines; the public renderer
emphasizes the last line. Empty/omitted fields fall back to the frontend's
literal defaults (`lib/home-copy.ts`).

#### `PUT /v1/admin/content/:pageKey`

Admin only. Creates or updates a page (`pageKey`: `home` | `courses` | `contact` | `products`).
The `products` page accepts the same fields as `courses`. JSON-only when there are no new files;
otherwise `multipart/form-data` built with `requestBody`/`FormData` (never set
`Content-Type` manually). Page-level image upload uses `hero_image`.

**Body (JSON):**

```json
{
  "first_text": "Conoce Tablas Pintas",
  "title": "Cursos que inspiran",
  "subtitle": "...",
  "hero_image_url": "https://...",
  "concept_variant": "default",
  "marquee_labels": ["Composición visual", "Cursos en vivo"],
  "cta_title": "Ver catálogo",
  "cta_link": "/cursos",
  "is_visible": true,
  "status": "published",
  "randomize_testimonials": true,
  "hero_slides": [
    {
      "title": "Bienvenidos",
      "hero_subtitle": "...",
      "text": "...",
      "has_buttons": true,
      "button1_link": "/cursos",
      "button1_title": "Ver cursos",
      "button2_link": "/contacto",
      "button2_title": "Contactar",
      "image_url": "https://...",
      "image_upload_index": 0
    }
  ],
  "about_sections": [
    {
      "title": "Nuestra experiencia",
      "subtitle": "...",
      "image_url": "https://...",
      "image_upload_index": 0
    }
  ],
  "home_sections": {
    "about": {
      "eyebrow": "Nuestro concepto",
      "title": "Tres pilares del\narte culinario",
      "description": "..."
    },
    "testimonials": { "eyebrow": "Testimonios", "title": "Lo que dicen nuestros\nalumnos" },
    "courses": {
      "eyebrow": "Próximas fechas",
      "title": "Cursos\nen vivo",
      "description": "...",
      "catalog_eyebrow": "TP / CATÁLOGO",
      "catalog_title": "Encuentra tu próxima mesa de inspiración.",
      "catalog_description": "...",
      "catalog_button_title": "Explorar catálogo"
    },
    "contact": {
      "eyebrow": "Contáctanos",
      "title": "¿Listo para crear tu\nobra maestra?",
      "description": "...",
      "aside_title": "Hagamos algo\ndelicioso\njuntos.",
      "email": "hola@tablaspintas.mx",
      "location": "Ciudad de México · México"
    },
    "footer": {
      "slogan": "El arte de presentar alimentos.",
      "copyright": "© 2020—2026 Tablas Pintas"
    }
  }
}
```

Each hero slide must have `image_url`, `video_url`, or an uploaded slide image.

**Multipart file fields (repeated arrays):**

| Field                  | Type   | Notes                                             |
| ---------------------- | ------ | ------------------------------------------------- |
| `hero_image`           | file   | Page-level hero image. Replaces `hero_image_url`. |
| `hero_slide_images`    | file[] | Repeated multipart array of slide images.         |
| `about_section_images` | file[] | Repeated multipart array of about-section images. |

`hero_slides[]` / `about_sections[]` objects carry an optional
`image_upload_index` — the zero-based index of the matching file within
`hero_slide_images` / `about_section_images`, respectively. Objects without an
index keep their existing URL-only `image_url` unchanged. Omit a file to
preserve the current media; send an empty `image_url` with no upload to clear
it. For the Courses and Products pages use `hero_image` (no slide/about arrays).

**Testimonials randomization:** the Home save always sends
`randomize_testimonials: true` and never sends `selected_comment_ids`. The
backend chooses and persists up to 3 random comments with `rating >= 4` and
returns them in `selected_comments`; the editor shows those saved picks. With no
candidates the selection is empty and the public `Testimonials` block keeps its
hardcoded defaults. The selection stays stable until the next Home save.

#### `GET /v1/admin/content/:pageKey`

Admin only (requires admin JWT). Reads a page **including drafts** with the same
shape as `GET /v1/content/:pageKey`. `pageKey`: `home` | `courses` | `contact` | `products`.
Used by the admin CMS editor to load unpublished content.

> **Contract assumption:** this route is consumed by the frontend's
> `api.adminContent` / `api.contentForEdit`. The editor prefers it and falls back
> to the public `GET /v1/content/:pageKey` (published only) when the admin GET is
> unavailable (`404/403/405`), so the panel keeps working on backends that only
> ship `PUT /v1/admin/content/:pageKey`.

#### `GET /v1/content/home/landing`

Public. Aggregated landing response: published home content (same shape as
`GET /v1/content/home`, including `selected_comments`) + site settings + the next
3 published, active courses ordered by transmission date ascending. Returns
`Cache-Control: public, max-age=60` and a strong `ETag`; sends `304` when
`If-None-Match` matches. Cache auto-invalidates on any admin update because the
ETag is derived from the full response payload.

**Response:**

```json
{
  "home": { "...mismo formato que GET /v1/content/home..." },
  "site_settings": { "...mismo formato que GET /v1/site-settings..." },
  "next_courses": [
    {
      "id": "uuid",
      "title": "Charcutería Básica",
      "subtitle": "...",
      "instructor_name": "Chef María",
      "price_mxn": 1500,
      "price_usd": 89.99,
      "duration_days": 30,
      "thumbnail_url": "...",
      "occupancy": 50,
      "date_of_transmission": "..."
    }
  ]
}
```

#### `GET /v1/site-settings`

Public.

**Response:**

```json
{
  "slogan": "Aprende, crea y comparte.",
  "phone": "+52 612 123 4567",
  "email": "hola@tablaspintas.com",
  "address": "La Paz, Baja California Sur",
  "sociallinks": [{ "network": "instagram", "url": "https://instagram.com/tablaspintas" }]
}
```

#### `PUT /v1/admin/site-settings`

Admin only.

**Body:**

```json
{
  "slogan": "...",
  "phone": "...",
  "email": "...",
  "address": "...",
  "social_links": [{ "network": "instagram", "url": "https://..." }]
}
```

---

### Contact

#### `POST /v1/contact`

Public.

**Body:**

```json
{
  "name": "María García",
  "email": "maria@ejemplo.com",
  "phone": "+52 612 123 4567",
  "subject": "Información de cursos",
  "message": "Me gustaría conocer próximos cursos."
}
```

**Response (201):**

```json
{
  "id": "uuid",
  "message": "Mensaje recibido correctamente",
  "notification": {
    "sent": true,
    "id": "email-provider-message-id"
  }
}
```

`notification.sent` can be `false` with `reason` `not_configured` or
`delivery_failed`. Submission is still stored; this field reports admin email delivery only.

#### `GET /v1/admin/contact`

Admin only. Query params: `page`, `limit` (server clamps `limit` to 50).

**Response (200):**

```json
{
  "submissions": [
    {
      "id": "uuid",
      "name": "María García",
      "email": "maria@ejemplo.com",
      "phone": "+52 612 123 4567",
      "subject": "Información de cursos",
      "message": "Me gustaría conocer próximos cursos.",
      "status": "new",
      "created_at": "2026-09-09T14:20:00.000Z"
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_count": 1
  }
}
```

#### `PATCH /v1/admin/contact/:id`

Admin only. Body `{ "status": "read" }` (`new`, `read`, `replied`, `archived`).

**Response (200):**

```json
{ "id": "uuid", "status": "read" }
```

---

### Products

Catálogo de productos (tablas) con ingredientes y rango de porciones. Precio en MXN.
Público: solo productos `published` y activos. Admin: incluye no publicados; `DELETE` archiva (soft delete).

#### `GET /v1/products`

Public. Query: `page` (default 1), `limit` (default 12, máx 50).

Orden: `sort_order` asc, `created_at` desc.

**Response:**

```json
{
  "products": [
    {
      "id": "uuid",
      "title": "Tabla de quesos mediana",
      "description": "Selección de quesos madurados...",
      "price_mxn": 850,
      "image_url": "https://.../products/images/uuid.webp",
      "servings_min": 2,
      "servings_max": 4,
      "ingredients": ["Queso manchego", "Nueces", "Miel"],
      "published": true,
      "sort_order": 0,
      "created_at": "2026-12-14T...",
      "updated_at": "2026-12-14T..."
    }
  ],
  "pagination": { "current_page": 1, "total_pages": 1, "total_count": 1 }
}
```

`image_url` puede ser `null`. `ingredients` viene ordenado.

#### `GET /v1/products/random`

Public. Query: `limit` (1..8, default 4). Orden aleatorio en cada llamada. Sin caché (no enviar `If-None-Match`).

**Response:** `{ "products": [ ProductItem, ... ] }` (mismo formato de ítem que arriba; puede venir vacío).

#### `GET /v1/products/:id`

Public. `id` UUID. **404** `RESOURCE_NOT_FOUND` si no existe, no está publicado o está archivado.

**Response:** `ProductItem`.

#### `GET /v1/admin/products`

Admin only. Query: `page`, `limit` (default 20, máx 50), `search` (título y descripción). Incluye no publicados; excluye archivados.

**Response:** `{ "products": [ProductItem], "pagination": { ... } }`.

#### `POST /v1/admin/products`

Admin only. `multipart/form-data` si hay imagen (campo `image`, máx 5 MB; JPEG/PNG/WebP/GIF); JSON si no.
No setear `Content-Type` manualmente con `FormData`.

**Body:**

```json
{
  "title": "Tabla de quesos mediana",
  "description": "Selección de quesos madurados...",
  "price_mxn": 850,
  "servings_min": 2,
  "servings_max": 4,
  "ingredients": "Queso manchego, Nueces, Miel",
  "published": false,
  "sort_order": 0
}
```

Reglas:

- `title` 2–255 chars; `description` 2–5000.
- `price_mxn` > 0 y ≤ 99999.99.
- `servings_min` ≥ 1; `servings_max` ≥ `servings_min`; ambos ≤ 50.
- `ingredients`: nombres separados por coma. Se recortan, se descartan vacíos, se eliminan duplicados (sin distinguir mayúsculas). Máx 30 ingredientes y 120 caracteres c/u. En JSON también acepta array.
- `published` default `false`; `sort_order` default `0`.

**Response (201):** `ProductItem`.

#### `PUT /v1/admin/products/:id`

Admin only. Mismo body, todos los campos opcionales (actualización parcial).

- Si envías `ingredients`, **reemplaza la lista completa** (`""` la vacía).
- Si envías `image`, reemplaza la imagen anterior.
- `servings_min <= servings_max` se valida con los valores efectivos (enviados o guardados).

**Response (200):** `ProductItem`.

#### `DELETE /v1/admin/products/:id`

Admin only. Soft delete: `is_active=false`, `published=false`. Conserva historial de pedidos.

**Response (200):** `{ "message": "Product archived successfully" }`

#### Errores Products

| Status | Cuándo                                                                                            |
| ------ | ------------------------------------------------------------------------------------------------- |
| 400    | Validación, `servings_min > servings_max`, >30 ingredientes, ingrediente >120 chars, `id` no UUID |
| 401    | Token ausente/inválido (rutas admin)                                                              |
| 403    | Rol no admin                                                                                      |
| 404    | Producto no encontrado / no publicado / archivado                                                 |
| 413    | Imagen > 5 MB                                                                                     |
| 415    | Tipo de imagen no permitido                                                                       |

---

### Orders

Pedido por WhatsApp. **No hay cobro en línea todavía** (Stripe checkout pendiente). El precio lo calcula
el backend desde la BD; el cliente nunca envía precio. El costo de envío **no** se cobra aquí: lo confirma
un asesor por WhatsApp.

#### `POST /v1/orders`

Public. Si envías JWT válido, el pedido se asocia al usuario; si no, es anónimo.

**Body:**

```json
{
  "items": [{ "product_id": "uuid", "quantity": 2 }],
  "fulfillment_type": "shipping_zmg",
  "customer_name": "María García",
  "customer_phone": "+52 333 368 5396",
  "customer_email": "maria@ejemplo.com",
  "address": "Calle Falsa 123, Guadalajara, Jalisco",
  "notes": "Entregar por la tarde"
}
```

- `items`: 1–20 líneas. `quantity` 1–50. **Un `product_id` solo puede aparecer una vez**; si se repite, responde 400 (combina cantidades en una línea).
- `fulfillment_type`: `pickup_branch` | `shipping_zmg` | `shipping_outside_zmg`.
- `customer_name`: 2–120. `customer_phone`: 8–20, dígitos y espacios, `+` opcional al inicio.
- `customer_email`: opcional, email válido.
- `address`: **obligatoria** en `shipping_zmg` / `shipping_outside_zmg` (10–500). Se ignora en `pickup_branch`.
- `notes`: opcional, máx 500.

**Response (201):**

```json
{
  "order_id": "uuid",
  "folio": "TP-20261214-K7QM",
  "status": "pending_whatsapp",
  "subtotal_mxn": 1700,
  "currency": "MXN",
  "shipping_note": "El costo de envío lo confirma un asesor por WhatsApp.",
  "whatsapp_url": "https://wa.me/523333685396?text=...",
  "whatsapp_message": "Hola, quiero confirmar mi pedido TP-20261214-K7QM de Tablas Pintas.\n\nProductos:\n- 2 x ..."
}
```

- `shipping_note` solo aparece en envíos.
- Flujo: guarda el pedido, abre `whatsapp_url` en nueva pestaña. El pedido queda en `pending_whatsapp` hasta que el equipo lo confirme.
- `whatsapp_message` incluye folio, productos con cantidad y precios, subtotal, tipo de entrega, sucursal (en recogida), dirección (en envíos), contacto y notas.

#### Errores Orders

| Status | Cuándo                                                                                                                                      |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | Validación; `Producto no disponible: <título>` (archivado, no publicado o inexistente); `address` faltante en envíos; `product_id` repetido |

---

### Payments

#### `POST /v1/enrollments/checkout`

Authenticated. Initiates Stripe Checkout or PayPal order.

**Body:**

```json
{
  "course_id": "uuid",
  "currency": "MXN",
  "provider": "stripe"
}
```

The frontend sends the course identifier and selected provider only. The backend must load the
published course and calculate the payable amount from its trusted price; it must ignore any
client-supplied amount. It then creates the provider session/order and returns the hosted
checkout URL. Never mark an enrollment paid from a browser redirect alone.

**Response (Stripe):**

```json
{
  "checkout_session_id": "cs_test_...",
  "checkout_url": "https://checkout.stripe.com/...",
  "expires_at": "2026-09-09T..."
}
```

**Response (PayPal):**

```json
{
  "checkout_order_id": "...",
  "checkout_url": "https://www.paypal.com/...",
  "expires_at": "2026-09-09T..."
}
```

The frontend verifies that the response has the provider's matching order/session ID and an HTTPS
`checkout_url` hosted under `stripe.com` or `paypal.com`, then stores only `{ course_id, provider }`
in `sessionStorage` and redirects. It never sends an amount.

Configure provider return URLs to:

- Stripe success: `/checkout/success?session_id={CHECKOUT_SESSION_ID}`; cancellation: `/checkout/cancel`.
- PayPal return: `/checkout/success`; cancellation: `/checkout/cancel`.

Return parameters and browser redirects do not prove payment. The success view polls
`GET /v1/users/me/courses` and only displays confirmation when the enrollment becomes `active` or
`completed`. A manual admin grant can make access active without confirming payment; the status is
for course access, not proof of payment. A pending enrollment without that grant remains without
access. A `409` from checkout means an existing purchase or pending checkout; the frontend refreshes
enrollment state and does not retry the POST automatically.

Stripe/PayPal secret credentials and webhook signature verification stay on the backend. PayPal
orders created with `intent: "CAPTURE"` must be captured server-side after approval; do not wait for
`PAYMENT.CAPTURE.COMPLETED` without first capturing the order. Activate enrollment only after the
capture is confirmed by a verified provider event.

---

### Admin

All require admin JWT.

#### `GET /v1/admin/users`

Query params: `page`, `limit`, `search`.

#### `GET /v1/admin/enrollments`

Query params: `page`, `limit`, `status` (`pending`, `completed`, `failed`, `canceled`, `refunded`), `course_id`, `start_date`, `end_date`.

`start_date` and `end_date` are inclusive `YYYY-MM-DD` dates applied to the
enrollment date. Results are paginated server-side:

```json
{
  "enrollments": [
    {
      "id": "enrollment-uuid",
      "user": { "id": "user-uuid", "full_name": "María García", "email": "maria@example.com" },
      "course": { "id": "course-uuid", "title": "Charcutería Básica" },
      "payment_status": "pending",
      "access_status": "active",
      "access_override": "granted",
      "access_until": "2026-10-09T19:00:00.000Z",
      "amount_paid": 1500,
      "currency": "MXN",
      "enrolled_at": "2026-09-09T14:20:00.000Z"
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 1,
    "total_count": 1,
    "limit": 20
  }
}
```

The admin view keeps payment and course access separate. `payment_status: "pending"` means the
provider has not confirmed payment. `access_status` is one of `pending`, `active`, `completed`,
`expired`, `revoked`, or `inactive`; manually granted access is represented by
`access_override: "granted"` and does not mark the payment completed.

#### `PATCH /v1/admin/enrollments/:id/access`

Admin only. Records the admin and reason in the audit log.

**Body:**

```json
{
  "action": "grant",
  "reason": "Transfer reviewed by admin"
}
```

`action` is `grant`, `revoke`, or `restore`. `reason` is required (5–500 characters).

- `grant`: only for a pending payment; enables access immediately and starts the course access
  period from approval time. Does not change `payment_status` or create a provider payment.
- `revoke`: removes the course from the user's list and blocks access, preserving the enrollment,
  payment history, and certificates.
- `restore`: returns the enrollment to its previous access state; a pending enrollment remains
  pending, while a previous manual grant or completed payment regains access subject to
  `access_until`.

**Response (200):**

```json
{
  "id": "enrollment-uuid",
  "payment_status": "pending",
  "access_status": "active",
  "access_override": "granted",
  "access_until": "2026-10-09T19:00:00.000Z",
  "message": "Enrollment access grant successful"
}
```

#### `GET /v1/admin/analytics`

**Response:**

```json
{
  "overview": {
    "total_users": 48,
    "total_revenue_mxn": 125000,
    "total_enrollments": 156,
    "courses_published": 12
  },
  "recent_enrollments": [...],
  "monthly_revenue": [],
  "top_courses": [...]
}
```

---

### Certificates

#### `POST /v1/certificates/generate`

Admin only.

**Body:**

```json
{
  "user_id": "uuid",
  "course_id": "uuid",
  "enrollment_id": "uuid",
  "pdf_url": "https://storage.example.com/certificates/cert-001.pdf"
}
```

#### `GET /v1/certificates/:id`

Authenticated. Users can access their own certificates; admins can access any.

---

## Webhooks

These are called by Stripe/PayPal, not the frontend:

- `POST /v1/webhooks/stripe`
- `POST /v1/webhooks/paypal`

They require valid provider signatures and are not throttled.

---

## Email Templates

Resend sends Spanish emails for:

- Welcome
- Course purchase confirmation
- Password reset
- Enrollment confirmation
- Certificate available
- Payment failed
- New contact submission notification to admin

Email sending is skipped if `RESEND_API_KEY` is not configured.

---

## CMS Data Model for UI

### Home page (`/v1/content/home`)

```ts
interface HomeSectionCopy {
  eyebrow?: string;
  title?: string;
  description?: string;
}

interface HomeCoursesSection extends HomeSectionCopy {
  catalog_eyebrow?: string;
  catalog_title?: string;
  catalog_description?: string;
  catalog_button_title?: string;
}

interface HomeContactSection extends HomeSectionCopy {
  aside_title?: string;
  email?: string;
  location?: string;
}

interface HomeFooterSection {
  slogan?: string;
  copyright?: string;
}

interface HomeSections {
  about?: HomeSectionCopy;
  testimonials?: HomeSectionCopy;
  courses?: HomeCoursesSection;
  contact?: HomeContactSection;
  footer?: HomeFooterSection;
}

interface HomePage {
  first_text?: string;
  title?: string;
  subtitle?: string;
  hero_image_url?: string;
  concept_variant?: string;
  marquee_labels?: string[];
  cta_title?: string;
  cta_link?: string;
  is_visible?: boolean;
  hero_slides: {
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
    image_upload_index?: number;
  }[];
  about_sections: {
    title: string;
    subtitle: string;
    image_url?: string;
    image_upload_index?: number;
  }[];
  selected_comments: {
    user_name: string;
    comment: string;
    rating?: number;
    is_verified_purchase: boolean;
    course_title: string;
  }[];
  home_sections?: HomeSections;
}
```

### Courses page (`/v1/content/courses`)

```ts
interface CoursesPage {
  first_text?: string;
  title?: string;
  subtitle?: string;
  hero_image_url?: string;
  concept_variant?: string;
}
```

### Products page (`/v1/content/products`)

```ts
interface ProductsPage {
  first_text?: string;
  title?: string;
  subtitle?: string;
  hero_image_url?: string;
  concept_variant?: string;
}
```

### Contact page (`/v1/content/contact`)

```ts
interface ContactPage {
  first_text?: string;
  title?: string;
  subtitle?: string;
  hero_image_url?: string;
}
```

### Site settings (`/v1/site-settings`)

```ts
interface SiteSettings {
  slogan?: string;
  phone?: string;
  email?: string;
  address?: string;
  sociallinks: { network: string; url: string }[];
}
```

### Home landing (`/v1/content/home/landing`)

```ts
interface HomeLanding {
  home: HomePage;
  site_settings: SiteSettings;
  next_courses: {
    id: string;
    title: string;
    subtitle?: string;
    instructor_name: string;
    price_mxn: number;
    price_usd?: number;
    duration_days: number;
    thumbnail_url?: string;
    occupancy: number;
    date_of_transmission: string;
  }[];
}
```

---

## Common Frontend Patterns

### Axios interceptor for refresh

```ts
let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      if (isRefreshing) {
        return new Promise((resolve) => {
          refreshSubscribers.push((token) => {
            original.headers["Authorization"] = `Bearer ${token}`;
            resolve(api(original));
          });
        });
      }
      isRefreshing = true;
      const csrf = document.cookie.match(/csrf_token=([^;]+)/)?.[1] ?? "";
      const { data } = await axios.post(
        "/v1/auth/refresh",
        {},
        {
          withCredentials: true,
          headers: { "X-CSRF-Token": csrf },
        },
      );
      setAccessToken(data.access_token);
      refreshSubscribers.forEach((cb) => cb(data.access_token));
      refreshSubscribers = [];
      isRefreshing = false;
      original.headers["Authorization"] = `Bearer ${data.access_token}`;
      return api(original);
    }
    return Promise.reject(error);
  },
);
```

### Fetch wrapper

```ts
async function apiFetch(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers,
  });
}
```

---

## Environment Variables for Frontend

```env
NEXT_PUBLIC_API_URL=https://api.tablaspintas.com/v1
NEXT_PUBLIC_FRONTEND_URL=https://tablaspintas.com
```

These are the only payment-flow variables needed by this frontend. Do not add provider secrets
or private keys to this file, and never prefix them with `NEXT_PUBLIC_`.

Configure the following in the **backend deployment environment** (names should match the
backend's configuration):

```env
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_WEBHOOK_ID=
FRONTEND_URL=https://tablaspintas.com
WHATSAPP_NUMBER=523333685396
PICKUP_BRANCH_NAME=Tablas Pintas Providencia
PICKUP_BRANCH_ADDRESS=C. Jesús García 2625 A, Lomas de Guevara, 44657 Guadalajara, Jal.
```

Use Stripe/PayPal sandbox credentials and webhook endpoints for testing, then replace them with
live credentials for production. Configure webhook URLs to the backend routes above and verify
provider signatures server-side. This repository contains the frontend only; it does not consume
or store these credentials.
