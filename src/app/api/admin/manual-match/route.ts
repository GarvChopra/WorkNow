import { NextResponse } from "next/server";
import { z } from "zod";
import {
  acceptJobAsWorker,
  addNotification,
  confirmBookingAtomic,
} from "@/features/bookings/lifecycle";
import { requireRole } from "@/lib/auth";
import { generateId, mutateDb } from "@/lib/db/store";

const manualMatchSchema = z.object({
  jobId: z.string().min(1),
  workerId: z.string().min(1),
  autoConfirm: z.boolean().default(false),
});

export async function POST(request: Request) {
  const auth = await requireRole(["admin"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = manualMatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Provide valid jobId and workerId" }, { status: 400 });
    }

    const { jobId, workerId, autoConfirm } = parsed.data;

    const result = await mutateDb((db) => {
      const job = db.jobs.find((j) => j.id === jobId);
      const worker = db.workerProfiles.find((w) => w.id === workerId);
      if (!job) throw new Error("Job not found");
      if (!worker) throw new Error("Worker not found");
      const workerUser = db.users.find((u) => u.id === worker.userId);
      if (workerUser?.isSuspended) {
        throw new Error("Cannot match a suspended worker");
      }
      if (!["open", "partially_filled"].includes(job.status)) {
        throw new Error(`Job is not open for matching (status: ${job.status})`);
      }

      const now = new Date().toISOString();
      if (!autoConfirm) {
        // Send a targeted admin manual offer for the worker to accept/decline voluntarily
        const existingOffer = db.jobOffers.find(
          (o) => o.jobId === job.id && o.workerId === worker.id
        );
        if (existingOffer) {
          existingOffer.status = "offer_received";
          existingOffer.source = "admin_manual";
        } else {
          db.jobOffers.unshift({
            id: generateId("offer"),
            jobId: job.id,
            workerId: worker.id,
            matchScore: 95,
            distanceKm: 0,
            source: "admin_manual",
            status: "offer_received",
            createdAt: now,
          });
        }

        addNotification(db, {
          userId: worker.userId,
          type: "new_work_offer",
          titleEn: `WorkNow matched you: ${job.title}`,
          titleHi: `WorkNow ने आपके लिए काम चुना: ${job.title}`,
          bodyEn: `${job.locality}, ${job.city} • ₹${job.wagePerWorker} • ${job.durationHours}h. Open to accept or decline.`,
          bodyHi: `${job.locality}, ${job.city} • ₹${job.wagePerWorker} • ${job.durationHours} घंटे। स्वीकार या अस्वीकार करने के लिए खोलें।`,
          relatedJobId: job.id,
        });

        return { mode: "offer_sent" };
      }

      // Admin concierge flow: create booking & confirm atomically
      const booking = acceptJobAsWorker(db, worker.id, job.id);
      const confirmed = confirmBookingAtomic(db, booking.id);
      return { mode: "confirmed", bookingId: confirmed.id };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Manual match failed" },
      { status: 400 }
    );
  }
}
