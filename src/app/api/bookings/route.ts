import { NextResponse } from "next/server";
import { z } from "zod";
import { acceptJobAsWorker } from "@/features/bookings/lifecycle";
import { presentBookingDetail } from "@/features/jobs/presenter";
import { requireRole } from "@/lib/auth";
import { generateId, getDb, mutateDb } from "@/lib/db/store";

export async function GET() {
  const auth = await requireRole(["worker", "employer", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const viewer = {
    role: auth.ctx.user.role,
    workerId: auth.ctx.workerProfile?.id,
    employerId: auth.ctx.employerProfile?.id,
  };

  let scoped = [...db.bookings];
  if (auth.ctx.user.role === "worker" && auth.ctx.workerProfile) {
    scoped = scoped.filter((b) => b.workerId === auth.ctx.workerProfile!.id);
  } else if (auth.ctx.user.role === "employer" && auth.ctx.employerProfile) {
    scoped = scoped.filter((b) => b.employerId === auth.ctx.employerProfile!.id);
  }

  scoped.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const detailed = scoped
    .map((b) => presentBookingDetail(db, b, viewer))
    .filter(Boolean);

  return NextResponse.json({ bookings: detailed });
}

const workerRespondSchema = z.object({
  jobId: z.string().min(1),
  action: z.enum(["accept", "decline"]),
  declineReason: z.string().trim().max(200).optional(),
});

export async function POST(request: Request) {
  const auth = await requireRole(["worker"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = workerRespondSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }

    const { jobId, action, declineReason } = parsed.data;

    const result = await mutateDb((db) => {
      const worker = db.workerProfiles.find((w) => w.userId === auth.ctx.user.id);
      if (!worker) throw new Error("Complete worker onboarding first.");

      if (action === "decline") {
        const now = new Date().toISOString();
        const existingOffer = db.jobOffers.find(
          (o) => o.jobId === jobId && o.workerId === worker.id
        );
        if (existingOffer) {
          existingOffer.status = "declined";
          existingOffer.declineReason = declineReason;
          existingOffer.respondedAt = now;
        } else {
          db.jobOffers.unshift({
            id: generateId("offer"),
            jobId,
            workerId: worker.id,
            matchScore: 0,
            distanceKm: 0,
            source: "worker_browse",
            status: "declined",
            declineReason,
            createdAt: now,
            respondedAt: now,
          });
        }
        return { declined: true };
      }

      const booking = acceptJobAsWorker(db, worker.id, jobId);
      return {
        booking: presentBookingDetail(db, booking, {
          role: "worker",
          workerId: worker.id,
        }),
      };
    });

    return NextResponse.json(result, { status: action === "accept" ? 201 : 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not process response" },
      { status: 400 }
    );
  }
}
