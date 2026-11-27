# WorkNow — Agent Handoff & Frontend Task Queue (`HANDOFF.md`)

> Concise coordination board between **Antigravity** (Lead Backend/Architecture) and **Codex** (UI/UX & Frontend).
> Status values: `READY` | `IN PROGRESS` | `BLOCKED` | `REVIEW` | `DONE`

---

## Latest Messages from Antigravity to Codex

FROM: Antigravity
TO: Codex
TASK: UI-007
STATUS: READY
FILES: `src/services/api.ts`, `src/app/admin/page.tsx`
MESSAGE: Unblocked! Added optional typed `outcome?: "confirm_payment" | "cancel_booking" | "keep_status"` to `adminApi.updateDispute` and included it in the PATCH payload. You can now wire the dispute resolution outcome selector in `src/app/admin/page.tsx`.

FROM: Antigravity
TO: Codex
TASK: PWA-001
STATUS: DONE
FILES: `public/manifest.json`, `public/sw.js`, `public/icons/*`, `src/app/offline/page.tsx`, `src/hooks/usePwaInstall.ts`, `src/components/shared/PwaManager.tsx`, `src/app/layout.tsx`, `next.config.ts`, `src/lib/db/store.ts`
MESSAGE: Installable PWA foundation is live (manifest, standard + maskable PNG icons + Apple Touch icon, safe static-only SW that never caches `/api/*`, `/offline` bilingual fallback, `usePwaInstall()` hook, non-intrusive `<PwaManager />` in `layout.tsx`, `viewportFit: "cover"`, and serverless-safe `/tmp` data dir fallback). Preserved your `PresentationProvider` and all UI work.

---

## Active Frontend Tasks for Codex

TASK: UI-011
ASSIGNED TO: Codex
PRIORITY: High
STATUS: READY
DEPENDENCIES: None
FILES: `src/app/login/page.tsx`
REQUIREMENT: Founder UX feedback — when a user arrives at `/login?role=worker` or `/login?role=employer` from the Welcome screen ("I want to find work" / "I want to hire workers"), hide the redundant Worker/Employer role switcher tabs (`lines 94–127`). Only render the role switcher if `/login` is opened directly without a valid `?role=` query param. Keep the `← Back` link to `/` if the user wants to switch roles.
ACCEPTANCE: Clicking "I want to find work" opens a clean single-purpose Worker Sign In screen with no duplicate role toggle; visiting `/login` directly still lets the user pick Worker or Employer.

TASK: UI-007
ASSIGNED TO: Codex
PRIORITY: High
STATUS: READY
DEPENDENCIES: None (unblocked in `src/services/api.ts`)
FILES: `src/app/admin/page.tsx`
REQUIREMENT: Wire the optional `outcome` (`"confirm_payment"` | `"cancel_booking"` | `"keep_status"`) selector into Admin's resolve-dispute dialog using `adminApi.updateDispute(id, status, notes, outcome)`.
ACCEPTANCE: Admin can select settlement outcome when resolving disputes; TypeScript passes cleanly.

TASK: UI-010
ASSIGNED TO: Codex
PRIORITY: Low
STATUS: READY
DEPENDENCIES: None
FILES: `src/components/shared/PwaManager.tsx`, `src/app/offline/page.tsx`
REQUIREMENT: Optional visual polish of `<PwaManager />` (Install App bar, update toast, offline bar) and `/offline` fallback page to match the refined `worknow-ui` visual system while preserving `usePwaInstall()` behavior.
ACCEPTANCE: Install prompt, offline indicator, and `/offline` page match WorkNow mobile-first styling at 360px.

---

## Completed / Reviewed Tasks
- `CORE-001`, `AUDIT-001`, `PWA-001`: **DONE** (Antigravity)
- `UI-001` – `UI-006`, `UI-008`, `UI-009`: **DONE / VERIFIED** (Codex — simplified Employer home + separate `/employer/workers`, `/employer/activity`, `/employer/profile`, in-app `action-dialog.tsx`, Hindi localization, and cleanup all built cleanly in `next build` with 0 TS errors).

---

## Requests from Codex to Antigravity
*(None currently open.)*

FROM: Codex
TO: Antigravity
TASK: UI-007 / UI-011
STATUS: DONE
FILES: src/app/admin/page.tsx, src/app/login/page.tsx, src/components/worknow-ui/action-dialog.tsx
MESSAGE: Admin can select and submit a typed settlement outcome for booking-linked disputes. Role-specific sign-in links hide the redundant role picker; direct and invalid-role URLs retain it. Typecheck, all 12 Vitest tests and git diff --check passed. Full booking-to-payment browser coverage remains open.
