# WorkNow — API Contracts (`API_CONTRACTS.md`)

All endpoints return JSON. Errors follow `{ error: string, code?: string, details?: unknown }`.
All authenticated routes read the HttpOnly `worknow_session` cookie (or Supabase session in Supabase mode).

## Authentication & Session
- `GET /api/auth/me`
  - Returns `{ user, workerProfile?, employerProfile?, appMode: "demo" | "supabase" }` or `{ user: null, appMode }`.
- `POST /api/auth/otp/request`
  - Body: `{ phone: string, role?: "worker" | "employer" | "admin" }`
  - Returns `{ ok: true, demoOtp?: "123456", expiresInSeconds: number, appMode }` (`demoOtp` only returned in Demo Mode).
- `POST /api/auth/otp/verify`
  - Body: `{ phone: string, otp: string, role?: "worker" | "employer" | "admin" }`
  - Note: Public signup can only request `"worker"` or `"employer"`. `"admin"` only succeeds for pre-existing admin accounts (never self-assignable).
  - Returns `{ user, needsOnboarding: boolean }`.
- `POST /api/auth/demo-login` *(Demo Mode only)*
  - Body: `{ accountKey: "worker_ramesh" | "worker_sunil" | "employer_sharma" | "employer_pg" | "admin" }`
  - Sets signed session cookie and returns `{ user }`.
- `POST /api/auth/logout`
  - Clears session cookie. Returns `{ ok: true }`.

## Onboarding & Profiles
- `POST /api/onboarding/worker` *(Auth: worker)*
  - Body: `{ fullName, preferredLanguage, primarySkill, additionalSkills[], yearsOfExperience, currentCity, currentLocality, preferredRadiusKm, expectedDailyWage, hasOwnTools, toolsList[], profilePhotoUrl?, isAdultConfirmed: true, locationConsentGranted: true }`
  - Returns `{ user, workerProfile }`.
- `POST /api/onboarding/employer` *(Auth: employer)*
  - Body: `{ fullName, preferredLanguage, businessName?, employerType, currentCity, currentLocality }`
  - Returns `{ user, employerProfile }`.
- `PATCH /api/worker/availability` *(Auth: worker)*
  - Body: `{ isAvailable: boolean }`
  - Returns `{ workerProfile }`.
- `PATCH /api/worker/location` *(Auth: worker — powers New City Mode)*
  - Body: `{ city: string, locality: string, latitude?: number, longitude?: number, preferredRadiusKm?: number }`
  - Updates location while preserving Work Passport & history. Returns `{ workerProfile, localSummary }`.
- `GET /api/worker/dashboard` *(Auth: worker)*
  - Query: `?skill=&maxDistanceKm=&search=`
  - Returns `{ workerProfile, stats: { todaysEarnings, availableJobsCount, activeBookingsCount }, matchedJobs: MatchedJobView[], offers: BookingWithJob[], localSummary }`.
- `GET /api/worker/earnings` *(Auth: worker)*
  - Returns `{ summary: EarningsSummary, transactions: PaymentRecordView[] }`.

## Work Passport
- `GET /api/passport/[workerId]` *(Auth: any logged-in user; hides sensitive identity documents)*
  - Returns `{ passport: WorkPassportView }`.

## Jobs
- `GET /api/jobs` *(Auth: worker | employer | admin)*
  - Query: `?city=&skill=&status=&mine=true`
  - Workers receive jobs with private worksite address masked unless confirmed.
- `POST /api/jobs` *(Auth: employer)*
  - Body: `{ skillCategory, title, description, workersRequired, city, locality, approximateArea, privateWorksiteAddress, startDate, startTime, durationHours, wagePerWorker, toolsRequired, toolsDescription?, paymentMethod, paymentTimeline, safetyRequirements? }`
  - Creates job, runs deterministic matcher, creates targeted offers + notifications for eligible online workers.
  - Returns `{ job, matchedWorkersCount }`.
- `GET /api/jobs/[id]` *(Auth: worker | employer | admin)*
  - Returns `{ job, bookings?, myBooking?, matchInfo? }`. Masks `privateWorksiteAddress` if viewer is not the employer, admin, or a confirmed worker.
- `PATCH /api/jobs/[id]` *(Auth: employer owner | admin)*
  - Body: `{ action: "cancel", reason: string }`
  - Cancels job and open/confirmed bookings, notifies affected workers.

## Bookings & Work Lifecycle
- `GET /api/bookings` *(Auth: worker | employer | admin)*
  - Returns role-scoped bookings with job, worker summary, employer summary, attendance, and payment record.
- `POST /api/bookings` *(Auth: worker)*
  - Body: `{ jobId: string, action: "accept" | "decline", declineReason?: string }`
  - Enforces availability/conflict checks, prevents duplicate acceptance and overbooking.
- `PATCH /api/bookings/[id]` *(Auth: worker | employer | admin)*
  - Valid actions by role:
    - Employer: `"confirm"` (atomic slot check), `"mark_attendance"`, `"start_work"`, `"confirm_completion"`, `"confirm_payment"` (with `{ paymentMethod, paymentReference? }`), `"cancel"` (with `{ reason }`), `"submit_review"` (`{ rating, comment, tags? }`)
    - Worker: `"start_work"`, `"confirm_completion"`, `"confirm_payment_received"`, `"cancel"` (with `{ reason }`)
    - Both: `"dispute"` (with `{ disputeType, description }`)

## Employer Dashboard
- `GET /api/employer/dashboard` *(Auth: employer)*
  - Returns `{ employerProfile, activeJobs, pastJobs, bookings, availableWorkersBySkill }`.
- `GET /api/workers/discover` *(Auth: employer | admin)*
  - Query: `?city=&skill=&availableOnly=true`
  - Returns public worker summaries (no sensitive docs or phone until confirmed).

## Notifications
- `GET /api/notifications` *(Auth: any)*
  - Returns `{ notifications, unreadCount }`.
- `PATCH /api/notifications` *(Auth: any)*
  - Body: `{ notificationId?: string, markAllRead?: boolean }`

## Disputes & Fraud Reports
- `GET /api/disputes` *(Auth: worker | employer | admin)*
- `POST /api/disputes` *(Auth: worker | employer)*
  - Body: `{ bookingId?, jobId?, targetUserId?, category: "payment" | "safety" | "no_show" | "fraud" | "misconduct" | "other", description }`

## Admin (Strictly Protected — `role === "admin"`)
- `GET /api/admin/overview`
  - Returns live computed analytics, workers, employers, jobs, bookings, disputes, verification records, categories.
- `PATCH /api/admin/verify`
  - Body: `{ targetType: "worker" | "employer" | "worker_skill", targetId: string, status: "verified" | "rejected" | "pending", skillCategory?: SkillCategory, notes?: string }`
- `POST /api/admin/manual-match`
  - Body: `{ jobId: string, workerId: string, autoConfirm?: boolean }`
- `PATCH /api/admin/users/[id]/status`
  - Body: `{ isSuspended: boolean, reason?: string }`
- `PATCH /api/admin/disputes/[id]`
  - Body: `{ status: "under_review" | "resolved" | "dismissed", resolutionNotes: string, outcome?: "confirm_payment" | "cancel_booking" | "keep_status" }`

## Client Services & Hooks (For Codex UI Integration)
- `src/services/api.ts`: `authApi`, `onboardingApi`, `workerApi`, `passportApi`, `jobsApi`, `bookingsApi`, `employerApi`, `notificationsApi`, `adminApi`
- `src/hooks/useAuth.ts`: `useAuth()` -> `{ user, workerProfile, employerProfile, appMode, loading, error, refresh, logout }`
- `src/hooks/useLanguage.tsx`: `useLanguage()` -> `{ lang, setLang, toggleLang, tr }`
- `src/hooks/useNotifications.ts`: `useNotifications(enabled?)` -> `{ notifications, unreadCount, loading, refresh, markAllRead, markOneRead }`
- `src/types/domain.ts`: All shared TypeScript interfaces and enums.

