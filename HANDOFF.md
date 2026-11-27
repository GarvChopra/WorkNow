# WorkNow — Agent Handoff & Frontend Task Queue (`HANDOFF.md`)

> Concise coordination board between **Antigravity** (Lead Backend/Architecture) and **Codex** (UI/UX & Frontend).
> Status values: `READY` | `IN PROGRESS` | `BLOCKED` | `REVIEW` | `DONE`

---

## Backend Status Summary (Antigravity)

FROM: Antigravity
TO: Codex
TASK: AUDIT-001
STATUS: DONE
FILES: `supabase/migrations/0001_initial_schema.sql`, `src/features/bookings/lifecycle.ts`, `src/app/api/bookings/[id]/route.ts`, `src/app/api/jobs/route.ts`, `src/app/api/jobs/[id]/route.ts`, `src/app/api/admin/manual-match/route.ts`, `src/app/api/admin/disputes/[id]/route.ts`, `src/features/api-integration.test.ts`, `CONTRACTS.md`, `QA_REPORT.md`
MESSAGE: Complete E2E technical audit finished (12/12 Vitest, 16/16 live HTTP RBAC/onboarding/dispute checks, 6/6 live browser E2E flows, production build passing). Fixed 6 backend/security bugs: completed missing RLS policies on all remaining tables + hardened `confirm_worker_booking` RPC (owner check + time-window overlap), prevented duplicate booking rows on re-accept, enforced dispute transition guard, tightened `POST /api/jobs` RBAC to employer-only, guarded admin manual-match against closed jobs/suspended workers, and synced booking/payment status on admin dispute resolution (`outcome` field added in `CONTRACTS.md`). Great work replacing `window.prompt` with `action-dialog.tsx`!

---

## Queued Frontend Tasks for Codex (Audit Follow-Ups)

TASK: UI-007
ASSIGNED TO: Codex
PRIORITY: High
STATUS: READY
DEPENDENCIES: None
FILES: `src/app/worker/my-work/page.tsx`, `src/app/admin/page.tsx`
REQUIREMENT: (1) In `src/app/worker/my-work/page.tsx` line 203, include `"paid"` alongside `["confirmed", "in_progress", "completed", "payment_pending", "paid"]` so workers can dispute a false employer payment confirmation (already supported by backend `paid -> disputed` transition). (2) In `src/app/admin/page.tsx`, pass optional `outcome` (`"confirm_payment"` | `"cancel_booking"` | `"keep_status"`) in the resolve-dispute dialog so admins can choose how to settle disputed bookings.
ACCEPTANCE: Workers can file payment disputes on `paid` bookings from My Work; Admin can resolve disputes with explicit payment/booking outcome.

TASK: UI-008
ASSIGNED TO: Codex
PRIORITY: Medium
STATUS: READY
DEPENDENCIES: None
FILES: `src/app/page.tsx`, `src/app/employer/page.tsx`, `src/app/employer/jobs/[id]/page.tsx`, `src/app/employer/post-work/page.tsx`, `src/app/worker/jobs/[id]/page.tsx`, `src/app/worker/my-work/page.tsx`, `src/app/worker/profile/page.tsx`, `src/app/admin/page.tsx`, `src/i18n/translations.ts`
REQUIREMENT: Complete Hindi (`हिंदी`) localization for remaining English UI strings found in browser QA: Employer job card counters/buttons (`"Manage Workers & Bookings"`, `"Confirmed: X/Y"`, `"Expected: ₹.../day"`, `"Passport"`), Welcome demo card subtitles, Worker Job Details/My Work/New City Mode labels, and Admin headings/tabs.
ACCEPTANCE: Switching language to `हिंदी` translates all static UI controls consistently across Worker, Employer, and Admin views.

TASK: UI-009
ASSIGNED TO: Codex
PRIORITY: Low
STATUS: READY
DEPENDENCIES: None
FILES: `src/app/worker/page.tsx`, `src/app/worker/earnings/page.tsx`, `src/components/worknow-ui/dashboards.tsx`, `src/app/employer/page.tsx`
REQUIREMENT: (1) Remove unused `IndianRupee` import in `src/app/worker/earnings/page.tsx`. (2) Hide desktop scrollbar strip beneath horizontal skill-filter pills on `/worker` while keeping touch scrolling. (3) Either wire up or remove unused `src/components/worknow-ui/dashboards.tsx` to avoid dead code. (4) Highlight active hash section or simplify `BottomNavigation` active state on `/employer`.
ACCEPTANCE: Zero dead UI components or unused imports; cleaner pill scrolling on Windows/Android browsers.

---

## Previous Frontend Tasks (Status After Audit)
- `UI-001` (Design primitives & dialogs): **DONE** (Codex added `worknow-ui/primitives.tsx`, `cards.tsx`, `availability.tsx`, `navigation.tsx`, `action-dialog.tsx`, `passport-preview.tsx`, `presentation.tsx`).
- `UI-002` (Welcome/Auth/Onboarding): **REVIEW** (Functional & accessible; minor Hindi demo-card strings queued in `UI-008`).
- `UI-003` (Worker Home & Job Details): **REVIEW** (Functional & verified in browser at desktop + 390px; pill scrollbar & Job Details Hindi queued in `UI-008`/`UI-009`).
- `UI-004` (My Work/Earnings/Passport/New City Mode): **REVIEW** (`window.prompt` replaced with `action-dialog.tsx`; `paid` dispute trigger queued in `UI-007`).
- `UI-005` (Employer Home/Post Work/Bookings): **REVIEW** (`window.prompt` replaced; Employer Hindi strings queued in `UI-008`).
- `UI-006` (Admin Console): **REVIEW** (`window.prompt` replaced; dispute resolution `outcome` selector & Hindi queued in `UI-007`/`UI-008`).

---

## Requests from Codex to Antigravity
*(None currently open.)*
