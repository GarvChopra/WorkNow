import { NextResponse } from "next/server";
import { z } from "zod";
import { addNotification, syncJobAggregateStatus } from "@/features/bookings/lifecycle";
import { requireRole } from "@/lib/auth";
import { mutateDb } from "@/lib/db/store";

const resolveDisputeSchema = z.object({
  status: z.enum(["under_review", "resolved", "dismissed"]),
  resolutionNotes: z.string().trim().min(3).max(500),
  outcome: z.enum(["confirm_payment", "cancel_booking", "keep_status"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = resolveDisputeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide status and resolution notes." },
        { status: 400 }
      );
    }

    await mutateDb((db) => {
      const dispute = db.disputes.find((d) => d.id === id);
      if (!dispute) throw new Error("Dispute not found");

      const now = new Date().toISOString();
      dispute.status = parsed.data.status;
      dispute.resolutionNotes = parsed.data.resolutionNotes;
      dispute.resolvedBy = auth.ctx.user.id;
      dispute.updatedAt = now;

      // Sync linked booking/payment when dispute is resolved or dismissed
      if (
        dispute.bookingId &&
        (parsed.data.status === "resolved" || parsed.data.status === "dismissed")
      ) {
        const booking = db.bookings.find((b) => b.id === dispute.bookingId);
        const payment = db.paymentRecords.find((p) => p.bookingId === dispute.bookingId);
        const job = booking ? db.jobs.find((j) => j.id === booking.jobId) : undefined;
        const outcome =
          parsed.data.outcome ??
          (parsed.data.status === "resolved" && payment ? "confirm_payment" : "keep_status");

        if (booking && booking.status === "disputed") {
          if (outcome === "confirm_payment") {
            booking.status = "paid";
            booking.updatedAt = now;
            if (payment) {
              payment.status = "confirmed";
              payment.employerConfirmedAt = payment.employerConfirmedAt || now;
              payment.workerConfirmedAt = payment.workerConfirmedAt || now;
              payment.updatedAt = now;
            }
          } else if (outcome === "cancel_booking") {
            booking.status = "cancelled";
            booking.cancelledBy = auth.ctx.user.id;
            booking.cancellationReason = parsed.data.resolutionNotes;
            booking.updatedAt = now;
          }
          if (job) {
            syncJobAggregateStatus(db, job);
          }
        }
      }

      addNotification(db, {
        userId: dispute.raisedBy,
        type: "dispute_updated",
        titleEn: `Dispute ${parsed.data.status}`,
        titleHi: `विवाद की स्थिति: ${parsed.data.status}`,
        bodyEn: parsed.data.resolutionNotes,
        bodyHi: parsed.data.resolutionNotes,
        relatedBookingId: dispute.bookingId,
      });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update dispute" },
      { status: 400 }
    );
  }
}
