import { APPROVED_CATEGORY_SLUGS } from "@/config/categories";
import { CURATED_LOCATIONS } from "@/config/locations";
import { getConfirmedBookingsCount } from "@/features/bookings/lifecycle";
import type {
  AppDatabase,
  Booking,
  BookingDetailView,
  Job,
  LocalCitySummary,
  MaskedJobView,
  UserRole,
} from "@/types/domain";

const UNLOCKED_ADDRESS_BOOKING_STATUSES = new Set([
  "confirmed",
  "in_progress",
  "completed",
  "payment_pending",
  "paid",
]);

/**
 * Masks private worksite address unless viewer is admin, job owner employer,
 * or a worker whose booking for this job is confirmed (or later).
 */
export function presentJobForViewer(
  db: AppDatabase,
  job: Job,
  viewer: { role: UserRole; workerId?: string; employerId?: string }
): MaskedJobView {
  const employer = db.employerProfiles.find((e) => e.id === job.employerId);
  const employerUser = employer
    ? db.users.find((u) => u.id === employer.userId)
    : undefined;

  const confirmedWorkersCount = getConfirmedBookingsCount(db, job.id);
  const acceptedWorkersCount = db.bookings.filter(
    (b) => b.jobId === job.id && b.status === "accepted"
  ).length;

  let canSeePrivateAddress = false;
  if (viewer.role === "admin") {
    canSeePrivateAddress = true;
  } else if (viewer.role === "employer" && viewer.employerId === job.employerId) {
    canSeePrivateAddress = true;
  } else if (viewer.role === "worker" && viewer.workerId) {
    const myBooking = db.bookings.find(
      (b) => b.jobId === job.id && b.workerId === viewer.workerId
    );
    if (myBooking && UNLOCKED_ADDRESS_BOOKING_STATUSES.has(myBooking.status)) {
      canSeePrivateAddress = true;
    }
  }

  const { privateWorksiteAddress, ...publicFields } = job;
  return {
    ...publicFields,
    privateWorksiteAddress: canSeePrivateAddress ? privateWorksiteAddress : null,
    employerName: employerUser?.fullName ?? "Employer",
    employerBusinessName: employer?.businessName,
    employerType: employer?.employerType ?? "individual",
    employerVerificationStatus: employer?.verificationStatus ?? "unverified",
    confirmedWorkersCount,
    acceptedWorkersCount,
    spotsRemaining: Math.max(0, job.workersRequired - confirmedWorkersCount),
  };
}

export function presentBookingDetail(
  db: AppDatabase,
  booking: Booking,
  viewer: { role: UserRole; workerId?: string; employerId?: string }
): BookingDetailView | null {
  const job = db.jobs.find((j) => j.id === booking.jobId);
  const worker = db.workerProfiles.find((w) => w.id === booking.workerId);
  const workerUser = worker
    ? db.users.find((u) => u.id === worker.userId)
    : undefined;
  const employer = db.employerProfiles.find((e) => e.id === booking.employerId);
  const employerUser = employer
    ? db.users.find((u) => u.id === employer.userId)
    : undefined;

  if (!job || !worker || !workerUser || !employer || !employerUser) {
    return null;
  }

  const revealPhones =
    viewer.role === "admin" || UNLOCKED_ADDRESS_BOOKING_STATUSES.has(booking.status);

  return {
    booking,
    job: presentJobForViewer(db, job, viewer),
    worker: {
      id: worker.id,
      userId: worker.userId,
      workerCode: worker.workerCode,
      fullName: workerUser.fullName,
      phone: revealPhones || viewer.workerId === worker.id ? workerUser.phone : null,
      primarySkill: worker.primarySkill,
      yearsOfExperience: worker.yearsOfExperience,
      currentCity: worker.currentCity,
      currentLocality: worker.currentLocality,
      hasOwnTools: worker.hasOwnTools,
      verificationStatus: worker.verificationStatus,
    },
    employer: {
      id: employer.id,
      userId: employer.userId,
      fullName: employerUser.fullName,
      businessName: employer.businessName,
      employerType: employer.employerType,
      verificationStatus: employer.verificationStatus,
      phone:
        revealPhones || viewer.employerId === employer.id
          ? employerUser.phone
          : null,
    },
    attendance: db.attendance.find((a) => a.bookingId === booking.id),
    payment: db.paymentRecords.find((p) => p.bookingId === booking.id),
    review: db.reviews.find((r) => r.bookingId === booking.id),
  };
}

export function buildLocalCitySummary(
  db: AppDatabase,
  city: string,
  locality: string
): LocalCitySummary {
  const locMeta = CURATED_LOCATIONS.find(
    (l) => l.city.toLowerCase() === city.toLowerCase()
  );
  const openJobsInCity = db.jobs.filter(
    (j) =>
      j.city.toLowerCase() === city.toLowerCase() &&
      ["open", "partially_filled"].includes(j.status)
  );
  const verifiedEmployerIds = new Set(
    db.employerProfiles
      .filter(
        (e) =>
          e.currentCity.toLowerCase() === city.toLowerCase() &&
          e.verificationStatus === "verified"
      )
      .map((e) => e.id)
  );

  const availableCategories = APPROVED_CATEGORY_SLUGS.map((slug) => ({
    skillSlug: slug,
    openJobsCount: openJobsInCity.filter((j) => j.skillSlug === slug).length,
  }));

  return {
    city,
    locality,
    isOperational: locMeta?.isOperational ?? city.toLowerCase() === "delhi",
    isDemoLocation: locMeta?.isDemoLocation ?? city.toLowerCase() !== "delhi",
    openJobsCount: openJobsInCity.length,
    verifiedEmployersCount: verifiedEmployerIds.size,
    availableCategories,
  };
}
