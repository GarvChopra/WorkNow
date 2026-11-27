import { generateId } from "@/lib/db/store";
import { hasWorkerTimingConflict } from "@/features/matching/matcher";
import type {
  AppDatabase,
  Booking,
  BookingStatus,
  Job,
  PaymentMethod,
} from "@/types/domain";

export const VALID_BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  open: ["offer_received", "accepted", "cancelled"],
  offer_received: ["accepted", "cancelled"],
  accepted: ["confirmed", "cancelled"],
  confirmed: ["in_progress", "cancelled", "disputed"],
  in_progress: ["completed", "payment_pending", "cancelled", "disputed"],
  completed: ["payment_pending", "paid", "disputed"],
  payment_pending: ["paid", "disputed"],
  paid: ["disputed"],
  cancelled: [],
  disputed: ["paid", "cancelled"],
};

const CONFIRMED_SLOT_STATUSES: BookingStatus[] = [
  "confirmed",
  "in_progress",
  "completed",
  "payment_pending",
  "paid",
];

export function canTransitionBookingStatus(
  from: BookingStatus,
  to: BookingStatus
): boolean {
  return VALID_BOOKING_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getConfirmedBookingsCount(db: AppDatabase, jobId: string): number {
  return db.bookings.filter(
    (b) => b.jobId === jobId && CONFIRMED_SLOT_STATUSES.includes(b.status)
  ).length;
}

export function syncJobAggregateStatus(db: AppDatabase, job: Job): void {
  if (job.status === "cancelled") return;

  const jobBookings = db.bookings.filter((b) => b.jobId === job.id);
  const confirmedOrBeyond = jobBookings.filter((b) =>
    CONFIRMED_SLOT_STATUSES.includes(b.status)
  );
  const hasDispute = jobBookings.some((b) => b.status === "disputed");
  const hasInProgress = jobBookings.some((b) => b.status === "in_progress");
  const allConfirmedFinished =
    confirmedOrBeyond.length >= job.workersRequired &&
    confirmedOrBeyond.every((b) =>
      ["completed", "payment_pending", "paid"].includes(b.status)
    );

  if (hasDispute) {
    job.status = "disputed";
  } else if (allConfirmedFinished) {
    job.status = "completed";
  } else if (hasInProgress) {
    job.status = "in_progress";
  } else if (confirmedOrBeyond.length >= job.workersRequired) {
    job.status = "filled";
  } else if (confirmedOrBeyond.length > 0) {
    job.status = "partially_filled";
  } else {
    job.status = "open";
  }
  job.updatedAt = new Date().toISOString();
}

export function addNotification(
  db: AppDatabase,
  params: {
    userId: string;
    type: AppDatabase["notifications"][number]["type"];
    titleEn: string;
    titleHi: string;
    bodyEn: string;
    bodyHi: string;
    relatedJobId?: string;
    relatedBookingId?: string;
  }
): void {
  db.notifications.unshift({
    id: generateId("notif"),
    userId: params.userId,
    type: params.type,
    titleEn: params.titleEn,
    titleHi: params.titleHi,
    bodyEn: params.bodyEn,
    bodyHi: params.bodyHi,
    relatedJobId: params.relatedJobId,
    relatedBookingId: params.relatedBookingId,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}

/**
 * Worker accepts a job -> creates booking in `accepted` state (prevents duplicate acceptance,
 * checks open quota and schedule conflicts).
 */
export function acceptJobAsWorker(
  db: AppDatabase,
  workerId: string,
  jobId: string
): Booking {
  const job = db.jobs.find((j) => j.id === jobId);
  if (!job) throw new Error("Job not found");
  if (!["open", "partially_filled"].includes(job.status)) {
    throw new Error("This job is no longer accepting new workers");
  }

  const confirmedCount = getConfirmedBookingsCount(db, job.id);
  if (confirmedCount >= job.workersRequired) {
    throw new Error("All required worker slots for this job are already filled");
  }

  const worker = db.workerProfiles.find((w) => w.id === workerId);
  const workerUser = worker ? db.users.find((u) => u.id === worker.userId) : undefined;
  if (workerUser?.isSuspended) {
    throw new Error("Suspended worker accounts cannot accept work");
  }

  const existingActiveBooking = db.bookings.find(
    (b) => b.jobId === job.id && b.workerId === workerId && b.status !== "cancelled"
  );
  if (existingActiveBooking) {
    throw new Error("You have already accepted this job");
  }

  if (hasWorkerTimingConflict(workerId, job, db.bookings, db.jobs)) {
    throw new Error(
      "Timing conflict: you already have a confirmed assignment overlapping this time slot"
    );
  }

  const now = new Date().toISOString();
  // Reuse previously cancelled row for (jobId, workerId) to stay consistent with PostgreSQL UNIQUE(job_id, worker_id)
  const previousCancelled = db.bookings.find(
    (b) => b.jobId === job.id && b.workerId === workerId && b.status === "cancelled"
  );
  let booking: Booking;
  if (previousCancelled) {
    previousCancelled.status = "accepted";
    previousCancelled.agreedWage = job.wagePerWorker;
    previousCancelled.cancelledBy = undefined;
    previousCancelled.cancellationReason = undefined;
    previousCancelled.updatedAt = now;
    booking = previousCancelled;
  } else {
    booking = {
      id: generateId("booking"),
      jobId: job.id,
      workerId,
      employerId: job.employerId,
      agreedWage: job.wagePerWorker,
      status: "accepted",
      createdAt: now,
      updatedAt: now,
    };
    db.bookings.unshift(booking);
  }

  // Update offer if one existed
  const offer = db.jobOffers.find((o) => o.jobId === job.id && o.workerId === workerId);
  if (offer) {
    offer.status = "accepted";
    offer.respondedAt = now;
  } else {
    db.jobOffers.unshift({
      id: generateId("offer"),
      jobId: job.id,
      workerId,
      matchScore: 80,
      distanceKm: 0,
      source: "worker_browse",
      status: "accepted",
      createdAt: now,
      respondedAt: now,
    });
  }

  // Notify employer
  const employer = db.employerProfiles.find((e) => e.id === job.employerId);
  if (employer) {
    addNotification(db, {
      userId: employer.userId,
      type: "new_work_offer",
      titleEn: `Worker accepted: ${job.title}`,
      titleHi: `कामगार ने काम स्वीकार किया: ${job.title}`,
      bodyEn: `${workerUser?.fullName ?? "A worker"} accepted your work requirement. Review their Work Passport to confirm.`,
      bodyHi: `${workerUser?.fullName ?? "एक कामगार"} ने आपका काम स्वीकार किया है। पुष्टि के लिए उनका वर्क पासपोर्ट देखें।`,
      relatedJobId: job.id,
      relatedBookingId: booking.id,
    });
  }

  return booking;
}

/**
 * Atomic booking confirmation by Employer or Admin.
 * Strictly prevents overbooking (confirmedCount < workersRequired) and worker schedule overlap.
 */
export function confirmBookingAtomic(
  db: AppDatabase,
  bookingId: string
): Booking {
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) throw new Error("Booking not found");
  if (!canTransitionBookingStatus(booking.status, "confirmed")) {
    throw new Error(`Cannot confirm booking in "${booking.status}" status`);
  }

  const job = db.jobs.find((j) => j.id === booking.jobId);
  if (!job) throw new Error("Associated job not found");
  if (job.status === "cancelled") {
    throw new Error("Cannot confirm booking for a cancelled job");
  }

  const confirmedCount = getConfirmedBookingsCount(db, job.id);
  if (confirmedCount >= job.workersRequired) {
    throw new Error(
      `Overbooking prevented: ${job.workersRequired} worker(s) already confirmed for this job`
    );
  }

  if (hasWorkerTimingConflict(booking.workerId, job, db.bookings, db.jobs, booking.id)) {
    throw new Error(
      "Schedule conflict: this worker is already confirmed for an overlapping job"
    );
  }

  booking.status = "confirmed";
  booking.updatedAt = new Date().toISOString();

  syncJobAggregateStatus(db, job);

  const worker = db.workerProfiles.find((w) => w.id === booking.workerId);
  if (worker) {
    addNotification(db, {
      userId: worker.userId,
      type: "booking_confirmed",
      titleEn: `Booking confirmed: ${job.title}`,
      titleHi: `बुकिंग की पुष्टि हुई: ${job.title}`,
      bodyEn: `Your assignment on ${job.startDate} at ${job.startTime} (₹${booking.agreedWage}) is confirmed. Full worksite address is now unlocked.`,
      bodyHi: `${job.startDate} को ${job.startTime} बजे (₹${booking.agreedWage}) आपका काम पक्का हो गया है। पूरा पता अब खुल गया है।`,
      relatedJobId: job.id,
      relatedBookingId: booking.id,
    });
  }

  return booking;
}

/**
 * Records completion from either worker or employer. Once both confirm (or employer confirms completion),
 * moves booking to `payment_pending` and creates a pending direct Cash/UPI payment record.
 */
export function recordCompletionConfirmation(
  db: AppDatabase,
  bookingId: string,
  actorRole: "worker" | "employer" | "admin"
): Booking {
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) throw new Error("Booking not found");
  const job = db.jobs.find((j) => j.id === booking.jobId);
  if (!job) throw new Error("Job not found");

  if (!["confirmed", "in_progress", "completed"].includes(booking.status)) {
    throw new Error(`Cannot mark completion from "${booking.status}" status`);
  }

  const now = new Date().toISOString();
  if (actorRole === "worker") {
    booking.workerCompletedAt = now;
  } else {
    booking.employerCompletedAt = now;
  }

  // Ensure attendance checkout recorded
  const att = db.attendance.find((a) => a.bookingId === booking.id);
  if (att && !att.checkedOutAt) {
    att.checkedOutAt = now;
  }

  if (booking.workerCompletedAt && booking.employerCompletedAt) {
    booking.status = "payment_pending";
  } else if (actorRole === "employer" || actorRole === "admin") {
    booking.status = "payment_pending";
  } else {
    booking.status = "completed";
  }
  booking.updatedAt = now;

  // Ensure pending payment record exists once work is completed / payment_pending
  let payment = db.paymentRecords.find((p) => p.bookingId === booking.id);
  if (!payment) {
    payment = {
      id: generateId("pay"),
      bookingId: booking.id,
      workerId: booking.workerId,
      employerId: booking.employerId,
      amount: booking.agreedWage,
      method: job.paymentMethod === "upi" ? "upi" : "cash",
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };
    db.paymentRecords.unshift(payment);
  }

  syncJobAggregateStatus(db, job);

  const worker = db.workerProfiles.find((w) => w.id === booking.workerId);
  const employer = db.employerProfiles.find((e) => e.id === booking.employerId);

  if (actorRole === "worker" && employer) {
    addNotification(db, {
      userId: employer.userId,
      type: "work_completed",
      titleEn: `Worker marked job complete: ${job.title}`,
      titleHi: `कामगार ने काम पूरा चिह्नित किया: ${job.title}`,
      bodyEn: `Please verify completion and confirm direct Cash/UPI payment of ₹${booking.agreedWage}.`,
      bodyHi: `कृपया काम की पुष्टि करें और ₹${booking.agreedWage} के नकद/यूपीआई भुगतान की पुष्टि करें।`,
      relatedJobId: job.id,
      relatedBookingId: booking.id,
    });
  } else if (worker) {
    addNotification(db, {
      userId: worker.userId,
      type: "payment_pending",
      titleEn: `Work completed — payment pending (₹${booking.agreedWage})`,
      titleHi: `काम पूरा — भुगतान बाकी (₹${booking.agreedWage})`,
      bodyEn: `Completion confirmed for ${job.title}. Direct payment confirmation pending.`,
      bodyHi: `${job.title} का काम पूरा हो गया है। सीधे भुगतान की पुष्टि बाकी है।`,
      relatedJobId: job.id,
      relatedBookingId: booking.id,
    });
  }

  return booking;
}

/**
 * Records direct Cash/UPI payment confirmation (no custody/escrow).
 */
export function recordPaymentConfirmation(
  db: AppDatabase,
  bookingId: string,
  actorRole: "worker" | "employer" | "admin",
  options: { method?: PaymentMethod; referenceNote?: string }
): Booking {
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) throw new Error("Booking not found");
  const job = db.jobs.find((j) => j.id === booking.jobId);
  if (!job) throw new Error("Job not found");

  if (!["completed", "payment_pending", "disputed"].includes(booking.status)) {
    throw new Error(`Payment cannot be confirmed while booking is "${booking.status}"`);
  }

  const now = new Date().toISOString();
  let payment = db.paymentRecords.find((p) => p.bookingId === booking.id);
  if (!payment) {
    payment = {
      id: generateId("pay"),
      bookingId: booking.id,
      workerId: booking.workerId,
      employerId: booking.employerId,
      amount: booking.agreedWage,
      method: options.method ?? (job.paymentMethod === "upi" ? "upi" : "cash"),
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };
    db.paymentRecords.unshift(payment);
  }

  if (options.method) payment.method = options.method;
  if (options.referenceNote) payment.referenceNote = options.referenceNote;

  if (actorRole === "employer" || actorRole === "admin") {
    payment.employerConfirmedAt = now;
  }
  if (actorRole === "worker" || actorRole === "admin") {
    payment.workerConfirmedAt = now;
  }

  // Mark paid when employer confirms payment (or worker confirms receipt)
  if (payment.employerConfirmedAt || payment.workerConfirmedAt) {
    payment.status = "confirmed";
    booking.status = "paid";
  }
  payment.updatedAt = now;
  booking.updatedAt = now;

  syncJobAggregateStatus(db, job);

  const worker = db.workerProfiles.find((w) => w.id === booking.workerId);
  if (worker) {
    addNotification(db, {
      userId: worker.userId,
      type: "payment_confirmed",
      titleEn: `Payment confirmed: ₹${payment.amount}`,
      titleHi: `भुगतान की पुष्टि हुई: ₹${payment.amount}`,
      bodyEn: `Direct ${payment.method.toUpperCase()} payment confirmed for ${job.title}. Your Work Passport & earnings have been updated.`,
      bodyHi: `${job.title} के लिए ₹${payment.amount} भुगतान की पुष्टि हुई। आपका वर्क पासपोर्ट और कमाई अपडेट हो गई है।`,
      relatedJobId: job.id,
      relatedBookingId: booking.id,
    });
  }

  return booking;
}
