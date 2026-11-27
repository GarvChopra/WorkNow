// WorkNow — Canonical Domain Types & Shared Interfaces
// Owned by Antigravity. Update API_CONTRACTS.md & HANDOFF.md before changing contracts.

export type UserRole = "worker" | "employer" | "admin";
export type LanguageCode = "en" | "hi";
export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";
export type SkillVerificationSource = "self_reported" | "verified";

// Strictly the 6 approved MVP service categories
export type SkillCategory =
  | "carpenter"
  | "general_helper"
  | "painter"
  | "plumber"
  | "electrician"
  | "loading_unloading";

export type EmployerType =
  | "individual"
  | "contractor"
  | "local_business"
  | "shopkeeper"
  | "property_manager"
  | "event_organiser";

export type JobStatus =
  | "open"
  | "partially_filled"
  | "filled"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "disputed";

export type BookingStatus =
  | "open"
  | "offer_received"
  | "accepted"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "payment_pending"
  | "paid"
  | "cancelled"
  | "disputed";

export type PaymentMethod = "cash" | "upi" | "cash_or_upi";
export type PaymentTimeline = "same_day" | "next_day" | "weekly";
export type PaymentRecordStatus = "pending" | "confirmed" | "disputed";

export type DisputeCategory =
  | "payment"
  | "safety"
  | "no_show"
  | "fraud"
  | "misconduct"
  | "other";

export type DisputeStatus = "open" | "under_review" | "resolved" | "dismissed";

export type NotificationType =
  | "new_work_offer"
  | "booking_confirmed"
  | "upcoming_reminder"
  | "job_cancelled"
  | "work_completed"
  | "payment_confirmed"
  | "payment_pending"
  | "verification_updated"
  | "dispute_updated";

export interface SkillDefinition {
  slug: SkillCategory;
  nameEn: string;
  nameHi: string;
  descriptionEn: string;
  descriptionHi: string;
  iconName: string;
  isActive: boolean;
  sortOrder: number;
}

export interface LocationOption {
  id: string;
  city: string;
  locality: string;
  state: string;
  latitude: number;
  longitude: number;
  isOperational: boolean;
  isDemoLocation: boolean;
}

export interface User {
  id: string;
  phone: string;
  fullName: string;
  role: UserRole;
  preferredLanguage: LanguageCode;
  isOnboarded: boolean;
  isSuspended: boolean;
  suspensionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkerSkillRecord {
  id: string;
  workerId: string;
  skillSlug: SkillCategory;
  isPrimary: boolean;
  verificationSource: SkillVerificationSource;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface WorkerAvailability {
  workerId: string;
  isAvailable: boolean;
  lastToggledAt: string;
  availableFromHour: number;
  availableToHour: number;
}

export interface WorkerProfile {
  id: string;
  userId: string;
  workerCode: string; // e.g., WN-DEL-1001
  primarySkill: SkillCategory;
  additionalSkills: SkillCategory[];
  yearsOfExperience: number;
  currentCity: string;
  currentLocality: string;
  homeCity?: string;
  latitude: number;
  longitude: number;
  preferredRadiusKm: number;
  expectedDailyWage: number;
  hasOwnTools: boolean;
  toolsList: string[];
  profilePhotoUrl?: string;
  verificationStatus: VerificationStatus;
  isAdultConfirmed: boolean;
  locationConsentGranted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmployerProfile {
  id: string;
  userId: string;
  businessName?: string;
  employerType: EmployerType;
  currentCity: string;
  currentLocality: string;
  latitude: number;
  longitude: number;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Job {
  id: string;
  employerId: string;
  skillSlug: SkillCategory;
  title: string;
  description: string;
  workersRequired: number;
  city: string;
  locality: string;
  approximateArea: string;
  privateWorksiteAddress: string;
  latitude: number;
  longitude: number;
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationHours: number;
  wagePerWorker: number;
  toolsRequired: boolean;
  toolsDescription?: string;
  paymentMethod: PaymentMethod;
  paymentTimeline: PaymentTimeline;
  safetyRequirements?: string;
  status: JobStatus;
  cancellationReason?: string;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface JobOffer {
  id: string;
  jobId: string;
  workerId: string;
  matchScore: number;
  distanceKm: number;
  source: "auto_match" | "worker_browse" | "admin_manual";
  status: "offer_received" | "accepted" | "declined" | "expired";
  declineReason?: string;
  createdAt: string;
  respondedAt?: string;
}

export interface Booking {
  id: string;
  jobId: string;
  workerId: string;
  employerId: string;
  agreedWage: number;
  status: BookingStatus;
  workerCompletedAt?: string;
  employerCompletedAt?: string;
  cancelledBy?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  bookingId: string;
  checkedInAt?: string;
  checkedOutAt?: string;
  confirmedByEmployer: boolean;
  onTime?: boolean;
  notes?: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  workerId: string;
  employerId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentRecordStatus;
  employerConfirmedAt?: string;
  workerConfirmedAt?: string;
  referenceNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewRecord {
  id: string;
  bookingId: string;
  workerId: string;
  employerId: string;
  rating: number;
  comment?: string;
  isDisputed: boolean;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  type: NotificationType;
  titleEn: string;
  titleHi: string;
  bodyEn: string;
  bodyHi: string;
  relatedJobId?: string;
  relatedBookingId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface VerificationRecord {
  id: string;
  subjectUserId: string;
  subjectType: "worker" | "employer" | "worker_skill";
  skillSlug?: SkillCategory;
  status: VerificationStatus;
  reviewedBy?: string;
  notes?: string;
  createdAt: string;
}

export interface DisputeRecord {
  id: string;
  bookingId?: string;
  jobId?: string;
  raisedBy: string;
  targetUserId?: string;
  category: DisputeCategory;
  description: string;
  status: DisputeStatus;
  resolvedBy?: string;
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// VIEW MODELS / API RESPONSE DTOS
// ============================================================================

export interface MaskedJobView extends Omit<Job, "privateWorksiteAddress"> {
  privateWorksiteAddress: string | null;
  employerName: string;
  employerBusinessName?: string;
  employerType: EmployerType;
  employerVerificationStatus: VerificationStatus;
  confirmedWorkersCount: number;
  acceptedWorkersCount: number;
  spotsRemaining: number;
}

export interface MatchExplanation {
  score: number;
  distanceKm: number;
  skillMatch: "primary" | "additional" | "none";
  withinRadius: boolean;
  wageCompatible: boolean;
  toolsCompatible: boolean;
  timingConflict: boolean;
  eligible: boolean;
  reasons: string[];
}

export interface MatchedJobView {
  job: MaskedJobView;
  match: MatchExplanation;
  offerStatus?: JobOffer["status"];
  booking?: Booking;
}

export interface BookingDetailView {
  booking: Booking;
  job: MaskedJobView;
  worker: {
    id: string;
    userId: string;
    workerCode: string;
    fullName: string;
    phone: string | null; // Masked until confirmed
    primarySkill: SkillCategory;
    yearsOfExperience: number;
    currentCity: string;
    currentLocality: string;
    hasOwnTools: boolean;
    verificationStatus: VerificationStatus;
  };
  employer: {
    id: string;
    userId: string;
    fullName: string;
    businessName?: string;
    employerType: EmployerType;
    verificationStatus: VerificationStatus;
    phone: string | null; // Masked until confirmed
  };
  attendance?: AttendanceRecord;
  payment?: PaymentRecord;
  review?: ReviewRecord;
}

export interface WorkHistoryEntry {
  bookingId: string;
  jobTitle: string;
  skillSlug: SkillCategory;
  city: string;
  locality: string;
  employerDisplayName: string;
  employerVerified: boolean;
  date: string;
  durationHours: number;
  agreedWage: number;
  paymentStatus: PaymentRecordStatus | "unrecorded";
  rating?: number;
  feedback?: string;
}

export interface WorkPassportView {
  workerId: string;
  workerCode: string;
  fullName: string;
  yearsOfExperience: number;
  currentCity: string;
  currentLocality: string;
  homeCity?: string;
  verificationStatus: VerificationStatus;
  hasOwnTools: boolean;
  toolsList: string[];
  skills: Array<{
    skillSlug: SkillCategory;
    isPrimary: boolean;
    verificationSource: SkillVerificationSource;
    verifiedAt?: string;
  }>;
  completedAssignments: number;
  totalWorkingDays: number;
  citiesWorked: string[];
  reliability: {
    completionRatePercent: number | null;
    onTimeRatePercent: number | null;
    totalConfirmedAssignments: number;
    cancelledByWorkerCount: number;
    averageRating: number | null;
    reviewCount: number;
  };
  feedback: Array<{
    id: string;
    employerName: string;
    jobTitle: string;
    city: string;
    rating: number;
    comment?: string;
    date: string;
    isDisputed: boolean;
  }>;
  workHistory: WorkHistoryEntry[];
}

export interface EarningsSummary {
  todayConfirmed: number;
  weekConfirmed: number;
  monthConfirmed: number;
  totalConfirmed: number;
  pendingAmount: number;
  disputedAmount: number;
  completedPaidJobsCount: number;
  pendingPaymentsCount: number;
}

export interface PaymentTransactionView {
  id: string;
  bookingId: string;
  jobTitle: string;
  skillSlug: SkillCategory;
  employerName: string;
  city: string;
  date: string;
  agreedWage: number;
  method: PaymentMethod;
  status: PaymentRecordStatus;
  employerConfirmedAt?: string;
  workerConfirmedAt?: string;
  referenceNote?: string;
}

export interface LocalCitySummary {
  city: string;
  locality: string;
  isOperational: boolean;
  isDemoLocation: boolean;
  openJobsCount: number;
  verifiedEmployersCount: number;
  availableCategories: Array<{
    skillSlug: SkillCategory;
    openJobsCount: number;
  }>;
}

export interface AdminAnalytics {
  totalWorkers: number;
  availableWorkers: number;
  verifiedWorkers: number;
  activeEmployers: number;
  verifiedEmployers: number;
  openWorkRequirements: number;
  confirmedBookings: number;
  completedPaidAssignments: number;
  pendingPaymentsCount: number;
  pendingPaymentsAmount: number;
  totalConfirmedWagesPaid: number;
  repeatEmployersCount: number;
  openDisputesCount: number;
  avgHoursToFirstPaidAssignment: number | null;
}

export interface AppDatabase {
  users: User[];
  skills: SkillDefinition[];
  locations: LocationOption[];
  workerProfiles: WorkerProfile[];
  workerSkills: WorkerSkillRecord[];
  workerAvailability: WorkerAvailability[];
  employerProfiles: EmployerProfile[];
  jobs: Job[];
  jobOffers: JobOffer[];
  bookings: Booking[];
  attendance: AttendanceRecord[];
  paymentRecords: PaymentRecord[];
  reviews: ReviewRecord[];
  notifications: NotificationRecord[];
  verificationRecords: VerificationRecord[];
  disputes: DisputeRecord[];
}
