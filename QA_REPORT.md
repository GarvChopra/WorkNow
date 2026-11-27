# WorkNow MVP v1 — Technical Audit & End-to-End QA Report (`QA_REPORT.md`)

**Audit Date:** 27 November 2026  
**Scope:** Full-stack backend, SQL/RLS schema, REST APIs, domain logic, security/RBAC, Codex UI integration, automated tests, production build, and live browser E2E testing (`http://localhost:3099`).

---

## 1. Automated & Live Verification Summary

| Check | Result | Details |
| --- | --- | --- |
| TypeScript (`npm run typecheck`) | **PASS** | `0` errors across all backend, API, shared types, hooks, and Codex UI files. |
| Unit & Domain Integration Tests (`npm run test`) | **PASS** | `12 / 12` Vitest tests passed (`src/features/core.test.ts` + `src/features/api-integration.test.ts`). |
| Production Build (`npm run build`) | **PASS** | All `34 / 34` static and dynamic routes compiled cleanly (Next.js 15.5.29). |
| Live Browser E2E Suite (Desktop + 390px Mobile) | **PASS** | `6 / 6` end-to-end workflows verified on live server with `0` console errors and `0` failed API calls. |
| Live HTTP API Security, Onboarding & Dispute Suite | **PASS** | `16 / 16` live HTTP cookie-session checks passed (`401`/`403` RBAC, OTP, onboarding, disputes, suspension). |
| ESLint (`npm run lint`) | **UNTESTED** | ESLint config/packages (`eslint`, `eslint-config-next`) are not installed in `package.json`. |
| Live Supabase PostgreSQL / SMS OTP Runtime | **UNTESTED** | No live Supabase credentials configured locally; verified schema/RLS/RPC statically and ran full E2E in Demo Mode (`LocalJsonStore`). |

---

## 2. Features Tested (End-to-End Verified)

1. **Welcome & Role Selection (`/`)** — Verified "I want to find work / काम ढूंढना है", "I want to hire workers / कामगार चाहिए", all 6 approved categories only, Demo Mode banner, and English ↔ Hindi switching.
2. **Authentication & RBAC (`/login`, `/api/auth/**`)** — Verified invalid OTP rejected (`401`), unauthenticated requests rejected (`401`), public self-registration as `admin` rejected (`403`), worker blocked from `POST /api/jobs` (`403`) and `/admin` (`403` + redirect to `/login?role=admin`), and suspended worker immediately blocked (`403`).
3. **Fresh Worker & Employer Onboarding (`/onboarding/worker`, `/onboarding/employer`)** — Verified new phone OTP signup triggers onboarding, generates unique `workerCode` (`WN-DEL-1004`), defaults `verificationStatus` to `unverified` (never fake-verified), requires 18+ and location consent, and persists employer profile.
4. **Worker Home, Availability & Discovery (`/worker`)** — Verified online/offline availability toggle persists across full reload, Today's Earnings & Available Jobs cards show live stored values, deterministic skill/distance matching works, and private worksite address remains hidden prior to booking confirmation.
5. **Complete Booking-to-Payment Lifecycle (`/worker/jobs/[id]` → `/employer/jobs/[id]` → `/worker/my-work` → `/worker/earnings`)** — Verified full live browser loop: Worker accepts `Furniture Assembly` (`₹650`) → Employer inspects Work Passport → Employer confirms atomically (`1/1` slots filled, private address unlocked) → Attendance confirmed (`in_progress`) → Marked completed (`payment_pending`) → Cash payment confirmed (`paid`) → Worker notifications updated → Worker Today's Earnings updated from `₹600` to `₹1,250` → Appears in My Work Completed tab.
6. **Multi-Worker Bulk Hiring (`/employer/post-work`)** — Posted 2-worker `Loading & Unloading` job (`₹750`/worker) in browser; verified redirect with `0 / 2` slots and deterministic matcher notification (`matched=1`). Unit/integration tests also verified 3-worker `partially_filled -> filled` progression and atomic overbooking rejection on the 4th worker.
7. **Work Passport (`/passport/[workerId]`, `/worker/profile`)** — Verified unique Worker ID (`WN-DEL-1001`), clear separation between independently `Verified skill` (`Carpenter`) and `Self-reported` skills (`General Helper`, `Painter`), reliability metrics, cross-city work history (`Patna` + `Delhi`), and zero exposure of sensitive identity documents.
8. **New City Mode (`/worker/profile`)** — Switched Ramesh Kumar to `Patna (Boring Road)` without creating a new account; confirmed Work Passport & history remained intact, `/worker` immediately showed Patna demo work, and switching back to `Delhi (Civil Lines)` restored Delhi listings.
9. **Disputes, Earnings Separation & Admin Console (`/admin`)** — Verified filing a payment dispute on a paid booking moves `₹650` out of confirmed earnings into `disputedAmount`; Admin resolution with `outcome: "confirm_payment"` restores booking to `paid` and updates confirmed earnings; Admin live analytics reflected `Completed Paid Assignments = 3` and `Confirmed Wages Paid = ₹2000`; verified skill verification toggle and user suspension enforcement.
10. **Mobile Responsiveness (`390x844`)** — Checked `/worker` and `/employer` at 390px width: `0` horizontal overflow, `44px–48px` touch targets on primary CTAs, bottom navigation clearance verified at bottom scroll.

---

## 3. Bugs Discovered & Fixed by Antigravity

| ID | Severity | Area | Bug Found | Fix Applied & Verified |
| --- | --- | --- | --- | --- |
| `BE-01` | **High** | `supabase/migrations/0001_initial_schema.sql` | RLS was enabled on 14 tables, but policies existed on only 5 tables (default-deny would block direct authenticated reads/writes on 9 tables). | Added explicit RLS policies for `worker_skills`, `worker_availability`, `jobs`, `job_offers`, `bookings`, `attendance`, `payment_records`, `reviews`, `verification_records`, plus `INSERT`/`UPDATE` on `disputes`. |
| `BE-02` | **High** | `supabase/migrations/0001_initial_schema.sql` | `confirm_worker_booking` RPC ignored `p_employer_user_id` ownership verification and checked same-date overlap instead of exact time-window overlap. | Added employer-owner/admin authorization check, cancelled-job check, and exact same-day minute-range overlap check. |
| `BE-03` | **High** | `src/features/bookings/lifecycle.ts` & `src/app/api/jobs/[id]/route.ts` | Re-accepting a previously cancelled job inserted a second `(jobId, workerId)` row (violating SQL UNIQUE parity); suspended workers were not guarded in domain helper. | Reactivates prior cancelled booking row cleanly, prefers non-cancelled booking in job details, and blocks suspended workers. Covered by Vitest. |
| `BE-04` | **Medium** | `src/app/api/bookings/[id]/route.ts` | `dispute` action did not check `canTransitionBookingStatus`, permitting invalid transitions from `cancelled` or already-`disputed` bookings. | Added `canTransitionBookingStatus(booking.status, "disputed")` guard. |
| `BE-05` | **Medium** | `src/app/api/admin/disputes/[id]/route.ts` | Resolving a dispute left linked `booking.status` and `payment.status` stuck in `"disputed"` permanently. | Added optional `outcome` (`confirm_payment` / `cancel_booking` / `keep_status`), synced booking/payment/job aggregate status, updated `CONTRACTS.md`, verified via live HTTP test. |
| `BE-06` | **Medium** | `src/app/api/jobs/route.ts`, `src/app/api/jobs/[id]/route.ts`, `src/app/api/admin/manual-match/route.ts` | `POST /api/jobs` allowed `admin` through RBAC before failing 400; `PATCH /api/jobs/[id]` allowed cancelling completed/cancelled jobs; manual-match allowed dispatching closed jobs or suspended workers. | Tightened `POST /api/jobs` to `requireRole(["employer"])`, guarded job cancellation on finished jobs, and guarded manual-match on open jobs & active workers. Verified via live HTTP test. |

---

## 4. UI / Frontend Issues Delegated to Codex (via `HANDOFF.md`)

- **`UI-007` (High):** Allow workers to click "Report Issue" on `paid` bookings in `src/app/worker/my-work/page.tsx` (so workers can contest false employer payment claims), and expose the `outcome` selector in Admin's resolve-dispute dialog (`src/app/admin/page.tsx`).
- **`UI-008` (Medium):** Complete Hindi (`हिंदी`) translations for remaining English strings on Employer cards/buttons, Welcome demo card subtitles, Worker Job Details/My Work/New City Mode, and Admin tabs/headings.
- **`UI-009` (Low):** Remove unused `IndianRupee` import in `src/app/worker/earnings/page.tsx`, hide the desktop scrollbar strip under horizontal filter pills on `/worker`, clean up or adopt unused `src/components/worknow-ui/dashboards.tsx`, and refine `/employer` bottom nav active state.

*(Note: Codex already resolved the earlier `window.prompt` issue by introducing `src/components/worknow-ui/action-dialog.tsx` across Worker My Work, Employer Manage Bookings, and Admin — verified `0` `window.prompt` calls remain in `src/`.)*

---

## 5. Remaining Blockers & Untested Functionality

- **Blockers for Local Demo Pilot:** None. All core worker, employer, and admin workflows operate end-to-end with real persistence.
- **Untested / Pending Before Production Deployment:**
  1. Live Supabase PostgreSQL migration execution (`0001_initial_schema.sql`), live Supabase Phone Auth SMS provider, and Supabase Realtime subscriptions (require external Supabase project credentials).
  2. Dedicated Supabase repository adapter implementing `store.ts` operations directly against PostgreSQL when `NEXT_PUBLIC_APP_MODE=supabase` (currently Demo Mode uses persistent `.worknow-data/db.json`, clearly labelled in UI and README).
  3. ESLint installation & automated lint rule verification (`eslint` + `eslint-config-next`).
  4. Real device browser GPS geolocation permission flow (only manual locality selection and Haversine helper were exercised; browser GPS denied fallback exists in code).

---

## 6. PWA & Codex Simplified Employer Verification (Pass 2)

| Check | Result | Details |
| --- | --- | --- |
| Manifest (`GET /manifest.json`) | **PASS** | HTTP `200`, `Content-Type: application/manifest+json`, `name: "WorkNow"`, `display: "standalone"`, `#16803C` / `#FFFFFF`. |
| PNG Icons (Standard, Maskable & Apple Touch) | **PASS** | All 5 PNG icons (`192`, `512`, `maskable-192`, `maskable-512`, `apple-touch-icon 180`) returned HTTP `200` `image/png`. |
| Service Worker Script (`GET /sw.js`) | **PASS** | HTTP `200`, `application/javascript`, `Cache-Control: no-cache, no-store, must-revalidate`, `Service-Worker-Allowed: /`. Source verified: static-only cache (`worknow-static-v1`), network-only `/api/*` with `503 no-store` offline JSON fallback. |
| Offline Screen (`GET /offline`) | **PASS** | Verified in browser in both English (`You are offline`) and Hindi (`इंटरनेट कनेक्शन नहीं है`) with zero console errors. |
| Codex Simplified Employer Routes (`/employer`, `/employer/workers`, `/employer/activity`, `/employer/profile`) | **PASS** | Verified on Desktop (`1280x800`) and Mobile (`390x844`): `0` console errors, `0` broken links, `0` horizontal overflow, Hindi/English toggle verified on `/employer/workers`. |
| Runtime `navigator.serviceWorker` & Real-Phone Install Prompt | **UNTESTED** | Browser QA sandbox disables `page.evaluate()` and requires live HTTPS origin for real Android/iOS installation. Must be verified directly on the deployed HTTPS URL. |

---

## 7. MVP Readiness Status

**Status: READY FOR PRIVATE GITHUB PUSH & HTTPS DEPLOYMENT (Free Tier)**  
- **Local Demo & PWA Assets:** Verified (`tsc` 0 errors, `12/12` Vitest, `16/16` live HTTP RBAC/onboarding/dispute checks, `38/38` Next.js production routes built, serverless `/tmp` fallback added in `store.ts`).
- **Remaining Blockers for Live Phone Testing:**
  1. GitHub CLI / account sign-in needed to create the private GitHub repository and push.
  2. Free HTTPS host connection (Vercel or Netlify) needed to deploy and obtain the public HTTPS URL for Android/iPhone PWA installation.
  3. *(Optional for permanent multi-device persistence)* Live Supabase credentials + Supabase repository adapter (currently Demo Mode stores data in `/tmp` on serverless containers, which resets across cold starts).
