import type { AdminAnalytics, AppDatabase } from "@/types/domain";

/**
 * Computes real-time platform analytics purely from actual stored records.
 * Primary success metric: completed paid assignments, not vanity signups.
 */
export function computeAdminAnalytics(db: AppDatabase): AdminAnalytics {
  const activeWorkerIds = new Set(
    db.workerProfiles
      .filter((w) => {
        const u = db.users.find((user) => user.id === w.userId);
        return u && !u.isSuspended;
      })
      .map((w) => w.id)
  );

  const availableWorkers = db.workerAvailability.filter(
    (a) => a.isAvailable && activeWorkerIds.has(a.workerId)
  ).length;

  const verifiedWorkers = db.workerProfiles.filter(
    (w) => w.verificationStatus === "verified"
  ).length;

  const activeEmployers = db.employerProfiles.filter((e) => {
    const u = db.users.find((user) => user.id === e.userId);
    return u && !u.isSuspended;
  }).length;

  const verifiedEmployers = db.employerProfiles.filter(
    (e) => e.verificationStatus === "verified"
  ).length;

  const openWorkRequirements = db.jobs.filter((j) =>
    ["open", "partially_filled"].includes(j.status)
  ).length;

  const confirmedBookings = db.bookings.filter((b) =>
    ["confirmed", "in_progress"].includes(b.status)
  ).length;

  const confirmedPayments = db.paymentRecords.filter((p) => p.status === "confirmed");
  const pendingPayments = db.paymentRecords.filter((p) => p.status === "pending");

  const completedPaidAssignments = confirmedPayments.length;
  const totalConfirmedWagesPaid = confirmedPayments.reduce(
    (sum, p) => sum + p.amount,
    0
  );
  const pendingPaymentsAmount = pendingPayments.reduce((sum, p) => sum + p.amount, 0);

  // Repeat employers: employers with >= 2 posted jobs or >= 2 paid bookings
  const employerJobCounts = new Map<string, number>();
  for (const job of db.jobs) {
    if (job.status !== "cancelled") {
      employerJobCounts.set(job.employerId, (employerJobCounts.get(job.employerId) ?? 0) + 1);
    }
  }
  const repeatEmployersCount = Array.from(employerJobCounts.values()).filter(
    (count) => count >= 2
  ).length;

  const openDisputesCount = db.disputes.filter((d) =>
    ["open", "under_review"].includes(d.status)
  ).length;

  // Time to first paid assignment (in hours) across workers who have >= 1 paid assignment
  const firstPaidDurations: number[] = [];
  for (const worker of db.workerProfiles) {
    const workerPaid = confirmedPayments
      .filter((p) => p.workerId === worker.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (workerPaid.length > 0) {
      const startMs = new Date(worker.createdAt).getTime();
      const paidMs = new Date(
        workerPaid[0].employerConfirmedAt || workerPaid[0].createdAt
      ).getTime();
      if (paidMs >= startMs) {
        firstPaidDurations.push((paidMs - startMs) / (1000 * 60 * 60));
      }
    }
  }
  const avgHoursToFirstPaidAssignment =
    firstPaidDurations.length > 0
      ? Math.round(
          (firstPaidDurations.reduce((a, b) => a + b, 0) / firstPaidDurations.length) *
            10
        ) / 10
      : null;

  return {
    totalWorkers: db.workerProfiles.length,
    availableWorkers,
    verifiedWorkers,
    activeEmployers,
    verifiedEmployers,
    openWorkRequirements,
    confirmedBookings,
    completedPaidAssignments,
    pendingPaymentsCount: pendingPayments.length,
    pendingPaymentsAmount,
    totalConfirmedWagesPaid,
    repeatEmployersCount,
    openDisputesCount,
    avgHoursToFirstPaidAssignment,
  };
}
