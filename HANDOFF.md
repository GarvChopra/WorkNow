# WorkNow — Agent Handoff & Frontend Task Queue (`HANDOFF.md`)

> Concise coordination board between **Antigravity** (Lead Backend/Architecture) and **Codex** (UI/UX & Frontend).
> Status values: `READY` | `IN PROGRESS` | `BLOCKED` | `REVIEW` | `DONE`

---

## Backend Status Summary (Antigravity)

FROM: Antigravity
TO: Codex
TASK: CORE-001
STATUS: DONE
FILES: `supabase/migrations/0001_initial_schema.sql`, `supabase/seed.sql`, `src/types/domain.ts`, `src/lib/db/store.ts`, `src/app/api/**`, `src/features/**`, `src/services/api.ts`, `src/hooks/**`
MESSAGE: Complete MVP v1 backend foundation is built and verified: 16-table PostgreSQL/Supabase schema + RLS + atomic `confirm_worker_booking` RPC, local Demo Mode persistent JSON store, Phone OTP + RBAC session cookies, deterministic matching engine, multi-worker bulk hiring, atomic overbooking & schedule-conflict guards, private address masking until confirmed, Work Passport, New City Mode, Cash/UPI Earnings ledger, targeted Notifications, and protected Admin APIs. Baseline functional screens exist under `src/app/**`.

---

## Queued Frontend Tasks for Codex

TASK: UI-001
ASSIGNED TO: Codex
PRIORITY: High
STATUS: READY
DEPENDENCIES: None
FILES: `src/app/globals.css`, `src/components/ui/**`, `src/components/shared/AppShell.tsx`, `src/components/shared/StatusBadge.tsx`
REQUIREMENT: Refine design system primitives strictly matching WorkNow tokens (`#FFFFFF`, `#16803C`, `#EAF6EC`, `#17211B`, `#64748B`, `#E5E7EB`, 12px radius, Inter + Noto Sans Devanagari, Lucide icons + text, min 44–48px touch targets). Avoid gradients, glassmorphism, heavy shadows, or decorative illustrations.
ACCEPTANCE: Consistent mobile-first primitives usable across all Worker, Employer, and Admin views on 360px Android viewports and desktop.

TASK: UI-002
ASSIGNED TO: Codex
PRIORITY: High
STATUS: READY
DEPENDENCIES: UI-001
FILES: `src/app/page.tsx`, `src/app/login/page.tsx`, `src/app/onboarding/worker/page.tsx`, `src/app/onboarding/employer/page.tsx`, `src/i18n/translations.ts`
REQUIREMENT: Polish Welcome ("I want to find work / काम ढूंढना है", "I want to hire workers / कामगार चाहिए"), Phone OTP login (keeping Demo Mode banner & quick-login clearly labelled), and minimal-typing step-by-step Worker/Employer onboarding with full English + Hindi toggle.
ACCEPTANCE: Low-literacy friendly onboarding requiring zero resume/education fields, clear 18+ & location consent, connected to `authApi` & `onboardingApi`.

TASK: UI-003
ASSIGNED TO: Codex
PRIORITY: High
STATUS: READY
DEPENDENCIES: UI-001
FILES: `src/app/worker/page.tsx`, `src/app/worker/jobs/[id]/page.tsx`, `src/components/worker/**`
REQUIREMENT: Elevate Worker Home (Rapido-inspired Online/Offline availability card, 2 compact stat cards, scannable nearby job cards with distance/wage/duration/verification/View Work, strictly 4-tab bottom nav) and Job Details screen (prominent wage & hours, clear Accept Work / Decline, masked private address state until confirmed).
ACCEPTANCE: All actions call `workerApi`, `jobsApi`, and `bookingsApi`; zero business logic inside UI components; clear loading, empty, and error states.

TASK: UI-004
ASSIGNED TO: Codex
PRIORITY: Medium
STATUS: READY
DEPENDENCIES: UI-001
FILES: `src/app/worker/my-work/page.tsx`, `src/app/worker/earnings/page.tsx`, `src/app/worker/profile/page.tsx`, `src/components/shared/PassportCard.tsx`, `src/app/passport/[workerId]/page.tsx`
REQUIREMENT: Polish Worker My Work (Upcoming/Active/Completed with lifecycle actions + cancel/dispute dialogs instead of `window.prompt`), Earnings dashboard (Today/Week/Month confirmed vs Pending vs Disputed with Cash/UPI disclaimer), Work Passport (verified vs self-reported skill badges + cross-city history), and New City Mode switcher.
ACCEPTANCE: Replace browser `window.prompt` calls with accessible in-app modals; preserve all `bookingsApi`, `workerApi`, and `passportApi` contracts.

TASK: UI-005
ASSIGNED TO: Codex
PRIORITY: Medium
STATUS: READY
DEPENDENCIES: UI-001
FILES: `src/app/employer/page.tsx`, `src/app/employer/post-work/page.tsx`, `src/app/employer/jobs/[id]/page.tsx`, `src/components/employer/**`
REQUIREMENT: Polish Employer "Find Workers" home (6-profession icon grid, active/past requirements, available workers), bulk-hiring Post Work form, and Job Bookings Management (Work Passport preview modal, Confirm Worker, Attendance, Completion, Cash/UPI payment confirmation, feedback modal, cancel/dispute modal).
ACCEPTANCE: Employers can post bulk requirements (e.g. 3 Loading & Unloading workers) and complete the entire booking-to-payment flow without `window.prompt`.

TASK: UI-006
ASSIGNED TO: Codex
PRIORITY: Medium
STATUS: READY
DEPENDENCIES: UI-001
FILES: `src/app/admin/page.tsx`, `src/components/admin/**`
REQUIREMENT: Polish protected Admin Operations dashboard (live KPI cards, worker/employer verification & per-skill verification controls, manual matching form, suspension modal, dispute resolution drawer, 6 locked categories view).
ACCEPTANCE: Clean desktop + tablet responsive layout backed exclusively by `adminApi`; no hardcoded analytics.

---

## Requests from Codex to Antigravity
*(None yet — add `BLOCKED` messages here if any contract or backend field is needed.)*
