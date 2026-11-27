import { NextResponse } from "next/server";
import { z } from "zod";
import { addNotification } from "@/features/bookings/lifecycle";
import { presentBookingDetail, presentJobForViewer } from "@/features/jobs/presenter";
import { evaluateWorkerJobMatch } from "@/features/matching/matcher";
import { requireRole } from "@/lib/auth";
import { getDb, mutateDb } from "@/lib/db/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["worker", "employer", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const db = await getDb();
  const job = db.jobs.find((j) => j.id === id);
  if (!job) {
    return NextResponse.json({ error: "Work requirement not found" }, { status: 404 });
  }

  const viewer = {
    role: auth.ctx.user.role,
    workerId: auth.ctx.workerProfile?.id,
    employerId: auth.ctx.employerProfile?.id,
  };

  const presentedJob = presentJobForViewer(db, job, viewer);

  if (auth.ctx.user.role === "worker" && auth.ctx.workerProfile) {
    const worker = auth.ctx.workerProfile;
    const avail = db.workerAvailability.find((a) => a.workerId === worker.id);
    const matchInfo = evaluateWorkerJobMatch(
      worker,
      job,
      Boolean(avail?.isAvailable),
      db.bookings,
      db.jobs
    );
    const myBookingRaw =
      db.bookings.find(
        (b) => b.jobId === job.id && b.workerId === worker.id && b.status !== "cancelled"
      ) ?? db.bookings.find((b) => b.jobId === job.id && b.workerId === worker.id);
    const myOffer = db.jobOffers.find(
      (o) => o.jobId === job.id && o.workerId === worker.id
    );
    return NextResponse.json({
      job: presentedJob,
      matchInfo,
      myOffer: myOffer ?? null,
      myBooking: myBookingRaw ? presentBookingDetail(db, myBookingRaw, viewer) : null,
    });
  }

  // Employer owner or admin gets all bookings for this job
  if (
    auth.ctx.user.role === "admin" ||
    auth.ctx.employerProfile?.id === job.employerId
  ) {
    const bookings = db.bookings
      .filter((b) => b.jobId === job.id)
      .map((b) => presentBookingDetail(db, b, viewer))
      .filter(Boolean);
    return NextResponse.json({ job: presentedJob, bookings });
  }

  return NextResponse.json({ job: presentedJob });
}

const cancelJobSchema = z.object({
  action: z.literal("cancel"),
  reason: z.string().trim().min(3).max(300),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["employer", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = cancelJobSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid cancellation reason." },
        { status: 400 }
      );
    }

    const updated = await mutateDb((db) => {
      const job = db.jobs.find((j) => j.id === id);
      if (!job) throw new Error("Job not found");
      if (
        auth.ctx.user.role === "employer" &&
        job.employerId !== auth.ctx.employerProfile?.id
      ) {
        throw new Error("You can only cancel your own work requirements");
      }
      if (["completed", "cancelled"].includes(job.status)) {
        throw new Error(`Cannot cancel a job that is already ${job.status}`);
      }

      const now = new Date().toISOString();
      job.status = "cancelled";
      job.cancellationReason = parsed.data.reason;
      job.updatedAt = now;

      // Cancel open/accepted/confirmed bookings and notify affected workers
      for (const booking of db.bookings) {
        if (
          booking.jobId === job.id &&
          ["open", "offer_received", "accepted", "confirmed"].includes(booking.status)
        ) {
          booking.status = "cancelled";
          booking.cancelledBy = auth.ctx.user.id;
          booking.cancellationReason = parsed.data.reason;
          booking.updatedAt = now;

          const worker = db.workerProfiles.find((w) => w.id === booking.workerId);
          if (worker) {
            addNotification(db, {
              userId: worker.userId,
              type: "job_cancelled",
              titleEn: `Job cancelled: ${job.title}`,
              titleHi: `काम रद्द हुआ: ${job.title}`,
              bodyEn: `Reason: ${parsed.data.reason}`,
              bodyHi: `कारण: ${parsed.data.reason}`,
              relatedJobId: job.id,
              relatedBookingId: booking.id,
            });
          }
        }
      }

      return presentJobForViewer(db, job, {
        role: auth.ctx.user.role,
        employerId: auth.ctx.employerProfile?.id,
      });
    });

    return NextResponse.json({ job: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not cancel job" },
      { status: 400 }
    );
  }
}
