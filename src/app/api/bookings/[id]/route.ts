import { NextResponse } from "next/server";
import { z } from "zod";
import {
  addNotification,
  canTransitionBookingStatus,
  confirmBookingAtomic,
  recordCompletionConfirmation,
  recordPaymentConfirmation,
  syncJobAggregateStatus,
} from "@/features/bookings/lifecycle";
import { presentBookingDetail } from "@/features/jobs/presenter";
import { requireRole } from "@/lib/auth";
import { generateId, mutateDb } from "@/lib/db/store";

const patchBookingSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("confirm") }),
  z.object({
    action: z.literal("mark_attendance"),
    onTime: z.boolean().default(true),
    notes: z.string().trim().max(240).optional(),
  }),
  z.object({ action: z.literal("start_work") }),
  z.object({ action: z.literal("confirm_completion") }),
  z.object({
    action: z.literal("confirm_payment"),
    method: z.enum(["cash", "upi", "cash_or_upi"]).default("cash"),
    referenceNote: z.string().trim().max(200).optional(),
  }),
  z.object({
    action: z.literal("confirm_payment_received"),
    referenceNote: z.string().trim().max(200).optional(),
  }),
  z.object({
    action: z.literal("cancel"),
    reason: z.string().trim().min(3).max(240),
  }),
  z.object({
    action: z.literal("submit_review"),
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().max(400).optional(),
  }),
  z.object({
    action: z.literal("dispute"),
    category: z.enum(["payment", "safety", "no_show", "fraud", "misconduct", "other"]),
    description: z.string().trim().min(5).max(500),
  }),
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["worker", "employer", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = patchBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid booking action payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const role = auth.ctx.user.role;

    const updated = await mutateDb((db) => {
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) throw new Error("Booking not found");
      const job = db.jobs.find((j) => j.id === booking.jobId);
      if (!job) throw new Error("Associated job not found");

      // Participant ownership check
      const isWorkerOwner =
        role === "worker" && auth.ctx.workerProfile?.id === booking.workerId;
      const isEmployerOwner =
        role === "employer" && auth.ctx.employerProfile?.id === booking.employerId;
      const isAdmin = role === "admin";

      if (!isWorkerOwner && !isEmployerOwner && !isAdmin) {
        throw new Error("You are not authorized to update this booking");
      }

      const now = new Date().toISOString();

      switch (input.action) {
        case "confirm": {
          if (!isEmployerOwner && !isAdmin) {
            throw new Error("Only the employer or admin can confirm a worker booking");
          }
          confirmBookingAtomic(db, booking.id);
          break;
        }

        case "mark_attendance": {
          if (!isEmployerOwner && !isAdmin) {
            throw new Error("Only the employer can confirm worker attendance");
          }
          if (!["confirmed", "in_progress"].includes(booking.status)) {
            throw new Error("Attendance can only be marked for confirmed or active bookings");
          }
          let att = db.attendance.find((a) => a.bookingId === booking.id);
          if (!att) {
            att = {
              id: generateId("att"),
              bookingId: booking.id,
              checkedInAt: now,
              confirmedByEmployer: true,
              onTime: input.onTime,
              notes: input.notes,
            };
            db.attendance.push(att);
          } else {
            att.checkedInAt = att.checkedInAt || now;
            att.confirmedByEmployer = true;
            att.onTime = input.onTime;
            att.notes = input.notes ?? att.notes;
          }
          if (booking.status === "confirmed") {
            booking.status = "in_progress";
            booking.updatedAt = now;
            syncJobAggregateStatus(db, job);
          }
          break;
        }

        case "start_work": {
          if (booking.status !== "confirmed") {
            throw new Error("Work can only start once the booking is confirmed");
          }
          booking.status = "in_progress";
          booking.updatedAt = now;
          let att = db.attendance.find((a) => a.bookingId === booking.id);
          if (!att) {
            db.attendance.push({
              id: generateId("att"),
              bookingId: booking.id,
              checkedInAt: now,
              confirmedByEmployer: isEmployerOwner || isAdmin,
              onTime: true,
            });
          }
          syncJobAggregateStatus(db, job);
          break;
        }

        case "confirm_completion": {
          recordCompletionConfirmation(db, booking.id, role);
          break;
        }

        case "confirm_payment": {
          if (!isEmployerOwner && !isAdmin) {
            throw new Error("Only the employer or admin can record payment sent");
          }
          recordPaymentConfirmation(db, booking.id, role, {
            method: input.method,
            referenceNote: input.referenceNote,
          });
          break;
        }

        case "confirm_payment_received": {
          if (!isWorkerOwner && !isAdmin) {
            throw new Error("Only the assigned worker can confirm payment receipt");
          }
          recordPaymentConfirmation(db, booking.id, "worker", {
            referenceNote: input.referenceNote,
          });
          break;
        }

        case "cancel": {
          if (["paid", "cancelled"].includes(booking.status)) {
            throw new Error(`Cannot cancel booking in "${booking.status}" status`);
          }
          booking.status = "cancelled";
          booking.cancelledBy = auth.ctx.user.id;
          booking.cancellationReason = input.reason;
          booking.updatedAt = now;
          syncJobAggregateStatus(db, job);

          const targetUserId = isWorkerOwner
            ? db.employerProfiles.find((e) => e.id === booking.employerId)?.userId
            : db.workerProfiles.find((w) => w.id === booking.workerId)?.userId;

          if (targetUserId) {
            addNotification(db, {
              userId: targetUserId,
              type: "job_cancelled",
              titleEn: `Booking cancelled: ${job.title}`,
              titleHi: `बुकिंग रद्द हुई: ${job.title}`,
              bodyEn: `Cancelled by ${role}. Reason: ${input.reason}`,
              bodyHi: `कारण: ${input.reason}`,
              relatedJobId: job.id,
              relatedBookingId: booking.id,
            });
          }
          break;
        }

        case "submit_review": {
          if (!isEmployerOwner) {
            throw new Error("Only the employer can submit assignment feedback");
          }
          if (!["completed", "payment_pending", "paid"].includes(booking.status)) {
            throw new Error("Feedback can only be submitted after work is completed");
          }
          const existing = db.reviews.find((r) => r.bookingId === booking.id);
          if (existing) {
            existing.rating = input.rating;
            existing.comment = input.comment;
          } else {
            db.reviews.unshift({
              id: generateId("rev"),
              bookingId: booking.id,
              workerId: booking.workerId,
              employerId: booking.employerId,
              rating: input.rating,
              comment: input.comment,
              isDisputed: false,
              createdAt: now,
            });
          }
          break;
        }

        case "dispute": {
          if (!canTransitionBookingStatus(booking.status, "disputed")) {
            throw new Error(`Cannot raise a dispute while booking is "${booking.status}"`);
          }
          booking.status = "disputed";
          booking.updatedAt = now;
          const payment = db.paymentRecords.find((p) => p.bookingId === booking.id);
          if (payment && input.category === "payment") {
            payment.status = "disputed";
            payment.updatedAt = now;
          }
          const targetUserId = isWorkerOwner
            ? db.employerProfiles.find((e) => e.id === booking.employerId)?.userId
            : db.workerProfiles.find((w) => w.id === booking.workerId)?.userId;

          db.disputes.unshift({
            id: generateId("disp"),
            bookingId: booking.id,
            jobId: job.id,
            raisedBy: auth.ctx.user.id,
            targetUserId,
            category: input.category,
            description: input.description,
            status: "open",
            createdAt: now,
            updatedAt: now,
          });
          syncJobAggregateStatus(db, job);
          break;
        }
      }

      return presentBookingDetail(db, booking, {
        role,
        workerId: auth.ctx.workerProfile?.id,
        employerId: auth.ctx.employerProfile?.id,
      });
    });

    return NextResponse.json({ booking: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Booking update failed" },
      { status: 400 }
    );
  }
}
