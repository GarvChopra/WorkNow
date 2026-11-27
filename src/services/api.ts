// Typed API client service layer.
// Presentation components & hooks call these functions — never raw fetch business logic.

import type {
  AdminAnalytics,
  BookingDetailView,
  DisputeCategory,
  EarningsSummary,
  EmployerProfile,
  EmployerType,
  LocalCitySummary,
  MaskedJobView,
  MatchedJobView,
  NotificationRecord,
  PaymentMethod,
  PaymentTimeline,
  PaymentTransactionView,
  SkillCategory,
  User,
  UserRole,
  WorkerAvailability,
  WorkerProfile,
  WorkPassportView,
} from "@/types/domain";

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface MeResponse {
  user: User | null;
  workerProfile?: WorkerProfile | null;
  employerProfile?: EmployerProfile | null;
  appMode: "demo" | "supabase";
}

export interface WorkerDashboardResponse {
  user: User;
  workerProfile: WorkerProfile;
  availability: WorkerAvailability;
  stats: {
    todaysEarnings: number;
    availableJobsCount: number;
    activeBookingsCount: number;
    unreadNotificationsCount: number;
  };
  matchedJobs: MatchedJobView[];
  localSummary: LocalCitySummary;
}

export interface EmployerDashboardResponse {
  user: User;
  employerProfile: EmployerProfile;
  activeJobs: MaskedJobView[];
  pastJobs: MaskedJobView[];
  bookings: BookingDetailView[];
  availableWorkersBySkill: Array<{ skillSlug: SkillCategory; availableCount: number }>;
  unreadNotificationsCount: number;
}

export const authApi = {
  me: () => apiFetch<MeResponse>("/api/auth/me"),
  requestOtp: (phone: string, role?: UserRole) =>
    apiFetch<{ ok: true; phone: string; demoOtp?: string; message?: string; appMode: string }>(
      "/api/auth/otp/request",
      { method: "POST", body: JSON.stringify({ phone, role }) }
    ),
  verifyOtp: (phone: string, otp: string, role?: UserRole) =>
    apiFetch<{ user: User; needsOnboarding: boolean }>("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone, otp, role }),
    }),
  demoLogin: (
    accountKey:
      | "worker_ramesh"
      | "worker_sunil"
      | "worker_ajay"
      | "employer_sharma"
      | "employer_anita"
      | "admin"
  ) =>
    apiFetch<{ user: User; needsOnboarding: boolean }>("/api/auth/demo-login", {
      method: "POST",
      body: JSON.stringify({ accountKey }),
    }),
  logout: () => apiFetch<{ ok: true }>("/api/auth/logout", { method: "POST" }),
};

export const onboardingApi = {
  completeWorker: (payload: {
    fullName: string;
    preferredLanguage: "en" | "hi";
    primarySkill: SkillCategory;
    additionalSkills: SkillCategory[];
    yearsOfExperience: number;
    currentCity: string;
    currentLocality: string;
    homeCity?: string;
    preferredRadiusKm: number;
    expectedDailyWage: number;
    hasOwnTools: boolean;
    toolsList: string[];
    profilePhotoUrl?: string;
    isAdultConfirmed: true;
    locationConsentGranted: true;
  }) =>
    apiFetch<{ user: User; workerProfile: WorkerProfile }>("/api/onboarding/worker", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  completeEmployer: (payload: {
    fullName: string;
    preferredLanguage: "en" | "hi";
    businessName?: string;
    employerType: EmployerType;
    currentCity: string;
    currentLocality: string;
  }) =>
    apiFetch<{ user: User; employerProfile: EmployerProfile }>("/api/onboarding/employer", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const workerApi = {
  getDashboard: (params?: { skill?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.skill) qs.set("skill", params.skill);
    if (params?.search) qs.set("search", params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<WorkerDashboardResponse>(`/api/worker/dashboard${suffix}`);
  },
  setAvailability: (isAvailable: boolean) =>
    apiFetch<{ availability: WorkerAvailability; workerProfile: WorkerProfile }>(
      "/api/worker/availability",
      { method: "PATCH", body: JSON.stringify({ isAvailable }) }
    ),
  updateLocation: (payload: {
    city: string;
    locality: string;
    latitude?: number;
    longitude?: number;
    preferredRadiusKm?: number;
  }) =>
    apiFetch<{ workerProfile: WorkerProfile; localSummary: LocalCitySummary }>(
      "/api/worker/location",
      { method: "PATCH", body: JSON.stringify(payload) }
    ),
  getEarnings: () =>
    apiFetch<{ summary: EarningsSummary; transactions: PaymentTransactionView[] }>(
      "/api/worker/earnings"
    ),
};

export const passportApi = {
  get: (workerId: string) =>
    apiFetch<{ passport: WorkPassportView }>(`/api/passport/${encodeURIComponent(workerId)}`),
};

export const jobsApi = {
  list: (params?: { city?: string; skill?: string; mine?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.city) qs.set("city", params.city);
    if (params?.skill) qs.set("skill", params.skill);
    if (params?.mine) qs.set("mine", "true");
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<{ jobs: MaskedJobView[] }>(`/api/jobs${suffix}`);
  },
  getById: (id: string) =>
    apiFetch<{
      job: MaskedJobView;
      bookings?: BookingDetailView[];
      myBooking?: BookingDetailView | null;
      matchInfo?: MatchedJobView["match"];
    }>(`/api/jobs/${encodeURIComponent(id)}`),
  create: (payload: {
    skillSlug: SkillCategory;
    title: string;
    description: string;
    workersRequired: number;
    city: string;
    locality: string;
    approximateArea: string;
    privateWorksiteAddress: string;
    startDate: string;
    startTime: string;
    durationHours: number;
    wagePerWorker: number;
    toolsRequired: boolean;
    toolsDescription?: string;
    paymentMethod: PaymentMethod;
    paymentTimeline: PaymentTimeline;
    safetyRequirements?: string;
  }) =>
    apiFetch<{ job: MaskedJobView; matchedWorkersCount: number }>("/api/jobs", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  cancel: (id: string, reason: string) =>
    apiFetch<{ job: MaskedJobView }>(`/api/jobs/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "cancel", reason }),
    }),
};

export const bookingsApi = {
  list: () => apiFetch<{ bookings: BookingDetailView[] }>("/api/bookings"),
  respond: (jobId: string, action: "accept" | "decline", declineReason?: string) =>
    apiFetch<{ booking?: BookingDetailView; declined?: boolean }>("/api/bookings", {
      method: "POST",
      body: JSON.stringify({ jobId, action, declineReason }),
    }),
  update: (
    bookingId: string,
    payload:
      | { action: "confirm" }
      | { action: "mark_attendance"; onTime?: boolean; notes?: string }
      | { action: "start_work" }
      | { action: "confirm_completion" }
      | { action: "confirm_payment"; method: PaymentMethod; referenceNote?: string }
      | { action: "confirm_payment_received"; referenceNote?: string }
      | { action: "cancel"; reason: string }
      | { action: "submit_review"; rating: number; comment?: string }
      | { action: "dispute"; category: DisputeCategory; description: string }
  ) =>
    apiFetch<{ booking: BookingDetailView }>(
      `/api/bookings/${encodeURIComponent(bookingId)}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),
};

export const employerApi = {
  getDashboard: () => apiFetch<EmployerDashboardResponse>("/api/employer/dashboard"),
  discoverWorkers: (params?: { city?: string; skill?: string; availableOnly?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.city) qs.set("city", params.city);
    if (params?.skill) qs.set("skill", params.skill);
    if (params?.availableOnly) qs.set("availableOnly", "true");
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<{
      workers: Array<{
        id: string;
        workerCode: string;
        fullName: string;
        primarySkill: SkillCategory;
        additionalSkills: SkillCategory[];
        yearsOfExperience: number;
        currentCity: string;
        currentLocality: string;
        expectedDailyWage: number;
        hasOwnTools: boolean;
        verificationStatus: string;
        isAvailable: boolean;
        completedAssignments: number;
      }>;
    }>(`/api/workers/discover${suffix}`);
  },
};

export const notificationsApi = {
  list: () =>
    apiFetch<{ notifications: NotificationRecord[]; unreadCount: number }>(
      "/api/notifications"
    ),
  markRead: (payload: { notificationId?: string; markAllRead?: boolean }) =>
    apiFetch<{ ok: true }>("/api/notifications", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};

export const adminApi = {
  getOverview: () =>
    apiFetch<{
      analytics: AdminAnalytics;
      workers: Array<
        WorkerProfile & {
          fullName: string;
          phone: string;
          isSuspended: boolean;
          suspensionReason?: string;
          isAvailable: boolean;
          skills: Array<{ skillSlug: SkillCategory; verificationSource: string }>;
          completedPaidCount: number;
          totalConfirmedEarnings: number;
        }
      >;
      employers: Array<
        EmployerProfile & {
          fullName: string;
          phone: string;
          isSuspended: boolean;
          suspensionReason?: string;
          postedJobsCount: number;
        }
      >;
      jobs: MaskedJobView[];
      bookings: BookingDetailView[];
      disputes: Array<{
        id: string;
        bookingId?: string;
        jobId?: string;
        raisedByName: string;
        raisedByRole: string;
        targetUserName: string | null;
        category: DisputeCategory;
        description: string;
        status: string;
        resolutionNotes?: string;
        createdAt: string;
      }>;
      categories: Array<{
        slug: SkillCategory;
        nameEn: string;
        nameHi: string;
        isActive: boolean;
      }>;
    }>("/api/admin/overview"),
  verify: (payload: {
    targetType: "worker" | "employer" | "worker_skill";
    targetId: string;
    status: "verified" | "rejected" | "pending" | "unverified";
    skillSlug?: SkillCategory;
    notes?: string;
  }) =>
    apiFetch<{ ok: true }>("/api/admin/verify", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  manualMatch: (payload: { jobId: string; workerId: string; autoConfirm?: boolean }) =>
    apiFetch<{ mode: string; bookingId?: string }>("/api/admin/manual-match", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  setUserSuspension: (userId: string, isSuspended: boolean, reason?: string) =>
    apiFetch<{ ok: true }>(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isSuspended, reason }),
    }),
  updateDispute: (
    disputeId: string,
    status: "under_review" | "resolved" | "dismissed",
    resolutionNotes: string,
    outcome?: "confirm_payment" | "cancel_booking" | "keep_status"
  ) =>
    apiFetch<{ ok: true }>(`/api/admin/disputes/${encodeURIComponent(disputeId)}`, {
      method: "PATCH",
      body: JSON.stringify({
        status,
        resolutionNotes,
        ...(outcome ? { outcome } : {}),
      }),
    }),
};
