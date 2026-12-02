# tablaspintasweb (Next.js 15 + React 19 + App Router)

- **Skills:** Follow `@frontend-design`, `@ui-ux-pro-max` + `@caveman`. Frontend-only repo (no backend here).

## Commands (`pnpm` 10.15.0)

- Install/Dev: `pnpm install` | `pnpm dev` (port `3030`; API `NEXT_PUBLIC_API_URL=http://localhost:3000/v1`)
- Checks/Format: `pnpm lint` | `pnpm build` | `pnpm format` (ESLint autofix; Prettier config `.prettierrc.json`: 100 cols, semi, double quotes, trailing commas). No test/typecheck scripts.

## Architecture & Constraints

- **Layout:** `app/` (App Router), `components/` (shared UI), `lib/` (API/auth/state).
- **API Client (`lib/api.ts`):** Route ALL API calls here (handles credentials, bearer auth, CSRF on refresh/logout, single 401 retry). Preserve `/v1` prefix and backend error shape.
- **Auth State:** Access token in `localStorage` (`lib/api.ts`); user state in Zustand (`lib/auth-store.ts`). Never read browser storage during SSR.
- **Checkout Security:** Send ONLY `{ course_id, currency, provider }`—never trust/send client price. `app/checkout/success` must poll enrollment status (never grant access via browser return or provider ID alone).
- **Uploads & PDFs:** Use `FormData` via `requestBody` in `lib/api.ts` (do NOT manually set `Content-Type`). Protected PDFs use `public/pdf.worker.min.mjs`.
- **Env & Design:** Never put payment secrets in `NEXT_PUBLIC_*` or commit env files. Access `Tablas.pen` ONLY via Pencil MCP tools (never text read).
- **Contracts:** Reference `FRONTEND_INTEGRATION.md`, `BACKEND_CHANGES_PROMPT.md`, and `api_complete.json`.
