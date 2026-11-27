import type {
  AppDatabase,
  EarningsSummary,
  PaymentTransactionView,
} from "@/types/domain";

function isSameCalendarDay(dateA: Date, dateB: Date): boolean {
  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

/**
 * Computes worker earnings strictly separating confirmed paid amounts from
 * pending and disputed amounts. Never counts pending or disputed wages as earned.
 */
export function computeWorkerEarnings(
  db: AppDatabase,
  workerId: string,
  now: Date = new Date()
): { summary: EarningsSummary; transactions: PaymentTransactionView[] } {
  const records = db.paymentRecords.filter((p) => p.workerId === workerId);

  const weekAgo = new Date(now);
  weekAgo.setDate(now.getDate() - 7);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  let todayConfirmed = 0;
  let weekConfirmed = 0;
  let monthConfirmed = 0;
  let totalConfirmed = 0;
  let pendingAmount = 0;
  let disputedAmount = 0;
  let completedPaidJobsCount = 0;
  let pendingPaymentsCount = 0;

  const transactions: PaymentTransactionView[] = [];

  for (const record of records) {
    const booking = db.bookings.find((b) => b.id === record.bookingId);
    const job = booking ? db.jobs.find((j) => j.id === booking.jobId) : undefined;
    const employer = db.employerProfiles.find((e) => e.id === record.employerId);
    const employerUser = employer
      ? db.users.find((u) => u.id === employer.userId)
      : undefined;

    const effectiveTimestamp =
      record.workerConfirmedAt || record.employerConfirmedAt || record.updatedAt;
    const effectiveDate = new Date(effectiveTimestamp);

    if (record.status === "confirmed") {
      totalConfirmed += record.amount;
      completedPaidJobsCount += 1;
      if (isSameCalendarDay(effectiveDate, now)) {
        todayConfirmed += record.amount;
      }
      if (effectiveDate >= weekAgo) {
        weekConfirmed += record.amount;
      }
      if (effectiveDate >= monthStart) {
        monthConfirmed += record.amount;
      }
    } else if (record.status === "pending") {
      pendingAmount += record.amount;
      pendingPaymentsCount += 1;
    } else if (record.status === "disputed") {
      disputedAmount += record.amount;
    }

    transactions.push({
      id: record.id,
      bookingId: record.bookingId,
      jobTitle: job?.title ?? "Work Assignment",
      skillSlug: job?.skillSlug ?? "general_helper",
      employerName: employer?.businessName || employerUser?.fullName || "Employer",
      city: job?.city ?? "Delhi",
      date: job?.startDate ?? record.createdAt.slice(0, 10),
      agreedWage: record.amount,
      method: record.method,
      status: record.status,
      employerConfirmedAt: record.employerConfirmedAt,
      workerConfirmedAt: record.workerConfirmedAt,
      referenceNote: record.referenceNote,
    });
  }

  transactions.sort((a, b) => b.date.localeCompare(a.date));

  return {
    summary: {
      todayConfirmed,
      weekConfirmed,
      monthConfirmed,
      totalConfirmed,
      pendingAmount,
      disputedAmount,
      completedPaidJobsCount,
      pendingPaymentsCount,
    },
    transactions,
  };
}
