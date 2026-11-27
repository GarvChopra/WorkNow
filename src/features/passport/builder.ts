import type { AppDatabase, WorkHistoryEntry, WorkPassportView } from "@/types/domain";

/**
 * Builds a worker's portable Work Passport.
 * - Explicitly separates verified skills from self-reported skills.
 * - Preserves full cross-city work history (e.g., Patna -> Delhi).
 * - Computes objective reliability indicators from recorded activity.
 * - Never includes sensitive identity documents or raw private addresses.
 */
export function buildWorkPassport(
  db: AppDatabase,
  workerId: string
): WorkPassportView | null {
  const worker = db.workerProfiles.find(
    (w) => w.id === workerId || w.userId === workerId || w.workerCode === workerId
  );
  if (!worker) return null;

  const user = db.users.find((u) => u.id === worker.userId);
  if (!user) return null;

  const workerSkillRows = db.workerSkills.filter((ws) => ws.workerId === worker.id);
  const skills =
    workerSkillRows.length > 0
      ? workerSkillRows.map((ws) => ({
          skillSlug: ws.skillSlug,
          isPrimary: ws.isPrimary,
          verificationSource: ws.verificationSource,
          verifiedAt: ws.verifiedAt,
        }))
      : [
          {
            skillSlug: worker.primarySkill,
            isPrimary: true,
            verificationSource: "self_reported" as const,
          },
          ...worker.additionalSkills.map((slug) => ({
            skillSlug: slug,
            isPrimary: false,
            verificationSource: "self_reported" as const,
          })),
        ];

  const workerBookings = db.bookings.filter((b) => b.workerId === worker.id);
  const confirmedOrCompleted = workerBookings.filter((b) =>
    ["confirmed", "in_progress", "completed", "payment_pending", "paid"].includes(b.status)
  );
  const completedBookings = workerBookings.filter((b) =>
    ["completed", "payment_pending", "paid"].includes(b.status)
  );
  const cancelledByWorkerCount = workerBookings.filter(
    (b) => b.status === "cancelled" && b.cancelledBy === worker.userId
  ).length;

  const workHistory: WorkHistoryEntry[] = [];
  const distinctDates = new Set<string>();
  const citiesSet = new Set<string>();

  for (const booking of completedBookings) {
    const job = db.jobs.find((j) => j.id === booking.jobId);
    if (!job) continue;

    distinctDates.add(job.startDate);
    citiesSet.add(job.city);

    const employer = db.employerProfiles.find((e) => e.id === booking.employerId);
    const employerUser = employer
      ? db.users.find((u) => u.id === employer.userId)
      : undefined;
    const payment = db.paymentRecords.find((p) => p.bookingId === booking.id);
    const review = db.reviews.find((r) => r.bookingId === booking.id);

    workHistory.push({
      bookingId: booking.id,
      jobTitle: job.title,
      skillSlug: job.skillSlug,
      city: job.city,
      locality: job.locality,
      employerDisplayName:
        employer?.businessName || employerUser?.fullName || "Employer",
      employerVerified: employer?.verificationStatus === "verified",
      date: job.startDate,
      durationHours: job.durationHours,
      agreedWage: booking.agreedWage,
      paymentStatus: payment?.status ?? "unrecorded",
      rating: review && !review.isDisputed ? review.rating : undefined,
      feedback: review && !review.isDisputed ? review.comment : undefined,
    });
  }

  workHistory.sort((a, b) => b.date.localeCompare(a.date));

  // Attendance on-time reliability
  const attendanceRecords = db.attendance.filter((a) =>
    completedBookings.some((b) => b.id === a.bookingId)
  );
  const onTimeTracked = attendanceRecords.filter((a) => typeof a.onTime === "boolean");
  const onTimeRatePercent =
    onTimeTracked.length > 0
      ? Math.round(
          (onTimeTracked.filter((a) => a.onTime).length / onTimeTracked.length) * 100
        )
      : null;

  const finishedDenominator = completedBookings.length + cancelledByWorkerCount;
  const completionRatePercent =
    finishedDenominator > 0
      ? Math.round((completedBookings.length / finishedDenominator) * 100)
      : null;

  const reviews = db.reviews.filter((r) => r.workerId === worker.id);
  const nonDisputedReviews = reviews.filter((r) => !r.isDisputed);
  const averageRating =
    nonDisputedReviews.length > 0
      ? Math.round(
          (nonDisputedReviews.reduce((acc, r) => acc + r.rating, 0) /
            nonDisputedReviews.length) *
            10
        ) / 10
      : null;

  const feedback = reviews
    .map((r) => {
      const booking = db.bookings.find((b) => b.id === r.bookingId);
      const job = booking ? db.jobs.find((j) => j.id === booking.jobId) : undefined;
      const employer = db.employerProfiles.find((e) => e.id === r.employerId);
      const employerUser = employer
        ? db.users.find((u) => u.id === employer.userId)
        : undefined;
      return {
        id: r.id,
        employerName: employer?.businessName || employerUser?.fullName || "Employer",
        jobTitle: job?.title ?? "Work Assignment",
        city: job?.city ?? "Delhi",
        rating: r.rating,
        comment: r.comment,
        date: r.createdAt.slice(0, 10),
        isDisputed: r.isDisputed,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  return {
    workerId: worker.id,
    workerCode: worker.workerCode,
    fullName: user.fullName,
    yearsOfExperience: worker.yearsOfExperience,
    currentCity: worker.currentCity,
    currentLocality: worker.currentLocality,
    homeCity: worker.homeCity,
    verificationStatus: worker.verificationStatus,
    hasOwnTools: worker.hasOwnTools,
    toolsList: worker.toolsList,
    skills,
    completedAssignments: completedBookings.length,
    totalWorkingDays: distinctDates.size,
    citiesWorked: Array.from(citiesSet),
    reliability: {
      completionRatePercent,
      onTimeRatePercent,
      totalConfirmedAssignments: confirmedOrCompleted.length,
      cancelledByWorkerCount,
      averageRating,
      reviewCount: nonDisputedReviews.length,
    },
    feedback,
    workHistory,
  };
}
