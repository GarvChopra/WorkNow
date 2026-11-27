import { describe, expect, it } from "vitest";
import {
  acceptJobAsWorker,
  confirmBookingAtomic,
  recordCompletionConfirmation,
  recordPaymentConfirmation,
} from "@/features/bookings/lifecycle";
import { buildLocalCitySummary, presentJobForViewer } from "@/features/jobs/presenter";
import { findEligibleWorkersForJob } from "@/features/matching/matcher";
import { createInitialSeedDatabase } from "@/lib/db/seedData";

describe("WorkNow Privacy, Bulk Hiring, Schedule Conflicts & New City Mode", () => {
  it("hides private worksite address from workers until booking is confirmed", () => {
    const db = createInitialSeedDatabase();
    const job = db.jobs.find((j) => j.id === "job-del-furniture")!;

    // Unbooked worker sees null private address
    const beforeAccept = presentJobForViewer(db, job, {
      role: "worker",
      workerId: "worker-ramesh",
    });
    expect(beforeAccept.privateWorksiteAddress).toBeNull();

    // Accepted (not yet confirmed) worker STILL cannot see private address
    const booking = acceptJobAsWorker(db, "worker-ramesh", job.id);
    const afterAccept = presentJobForViewer(db, job, {
      role: "worker",
      workerId: "worker-ramesh",
    });
    expect(afterAccept.privateWorksiteAddress).toBeNull();

    // Confirmed worker unlocks private address
    confirmBookingAtomic(db, booking.id);
    const afterConfirm = presentJobForViewer(db, job, {
      role: "worker",
      workerId: "worker-ramesh",
    });
    expect(afterConfirm.privateWorksiteAddress).toBe(job.privateWorksiteAddress);

    // Job owner employer always sees private address
    const asEmployer = presentJobForViewer(db, job, {
      role: "employer",
      employerId: job.employerId,
    });
    expect(asEmployer.privateWorksiteAddress).toBe(job.privateWorksiteAddress);
  });

  it("supports bulk hiring (3 workers) with partially_filled -> filled progression and blocks 4th worker", () => {
    const db = createInitialSeedDatabase();
    const bulkJob = db.jobs.find((j) => j.id === "job-del-loading-bulk")!;
    expect(bulkJob.workersRequired).toBe(3);

    const b1 = acceptJobAsWorker(db, "worker-ramesh", bulkJob.id);
    const b2 = acceptJobAsWorker(db, "worker-sunil", bulkJob.id);
    const b3 = acceptJobAsWorker(db, "worker-ajay", bulkJob.id);

    confirmBookingAtomic(db, b1.id);
    expect(bulkJob.status).toBe("partially_filled");

    confirmBookingAtomic(db, b2.id);
    expect(bulkJob.status).toBe("partially_filled");

    confirmBookingAtomic(db, b3.id);
    expect(bulkJob.status).toBe("filled");

    // Attempting a 4th worker acceptance must fail
    expect(() => acceptJobAsWorker(db, "worker-extra", bulkJob.id)).toThrow(
      /no longer accepting|already filled/i
    );
  });

  it("prevents a worker from accepting an overlapping job on the same date & time", () => {
    const db = createInitialSeedDatabase();
    // job-del-loading-bulk is tomorrow 09:00 for 8 hours (09:00-17:00)
    // job-del-electric-pg is tomorrow 10:00 for 4 hours (10:00-14:00) -> overlaps!
    const b1 = acceptJobAsWorker(db, "worker-sunil", "job-del-loading-bulk");
    confirmBookingAtomic(db, b1.id);

    expect(() => acceptJobAsWorker(db, "worker-sunil", "job-del-electric-pg")).toThrow(
      /Timing conflict/i
    );
  });

  it("switches worker city in New City Mode and discovers local jobs in the new city", () => {
    const db = createInitialSeedDatabase();
    const ramesh = db.workerProfiles.find((w) => w.id === "worker-ramesh")!;

    // Move Ramesh temporarily to Patna (Demo City)
    ramesh.currentCity = "Patna";
    ramesh.currentLocality = "Boring Road";
    ramesh.latitude = 25.6155;
    ramesh.longitude = 85.1187;

    const patnaJob = db.jobs.find((j) => j.id === "job-patna-open-demo")!;
    const eligible = findEligibleWorkersForJob(db, patnaJob);
    expect(eligible.some((e) => e.worker.id === "worker-ramesh")).toBe(true);

    const summary = buildLocalCitySummary(db, "Patna", "Boring Road");
    expect(summary.isDemoLocation).toBe(true);
    expect(summary.openJobsCount).toBeGreaterThanOrEqual(1);
  });

  it("marks job completed only when all confirmed workers finish", () => {
    const db = createInitialSeedDatabase();
    const job = db.jobs.find((j) => j.id === "job-del-paint-room")!; // 2 workers required
    const b1 = acceptJobAsWorker(db, "worker-ramesh", job.id);
    const b2 = acceptJobAsWorker(db, "worker-ajay", job.id);
    confirmBookingAtomic(db, b1.id);
    confirmBookingAtomic(db, b2.id);
    expect(job.status).toBe("filled");

    recordCompletionConfirmation(db, b1.id, "employer");
    recordPaymentConfirmation(db, b1.id, "employer", { method: "cash" });
    // Second worker hasn't finished yet -> job not yet completed
    expect(job.status).not.toBe("completed");

    recordCompletionConfirmation(db, b2.id, "employer");
    recordPaymentConfirmation(db, b2.id, "employer", { method: "upi" });
    expect(job.status).toBe("completed");
  });

  it("reuses cancelled booking row when a worker re-accepts the same job without duplicating rows", () => {
    const db = createInitialSeedDatabase();
    const b1 = acceptJobAsWorker(db, "worker-ramesh", "job-del-furniture");
    b1.status = "cancelled";
    b1.cancelledBy = "user-worker-ramesh";

    const countBefore = db.bookings.length;
    const b2 = acceptJobAsWorker(db, "worker-ramesh", "job-del-furniture");
    expect(b2.id).toBe(b1.id);
    expect(b2.status).toBe("accepted");
    expect(db.bookings.length).toBe(countBefore);
  });

  it("blocks suspended workers from accepting work and allows non-overlapping same-day jobs", () => {
    const db = createInitialSeedDatabase();
    const rameshUser = db.users.find((u) => u.id === "user-worker-ramesh")!;
    rameshUser.isSuspended = true;
    expect(() => acceptJobAsWorker(db, "worker-ramesh", "job-del-furniture")).toThrow(
      /Suspended/i
    );
    rameshUser.isSuspended = false;

    // Today Ramesh already has job-del-past-today (08:30, 3h -> ends 11:30, paid).
    // job-del-furniture is today 14:00 (3h) -> does NOT overlap, should succeed!
    const b = acceptJobAsWorker(db, "worker-ramesh", "job-del-furniture");
    expect(b.status).toBe("accepted");
  });
});
