import { NextResponse } from "next/server";
import { computeWorkerEarnings } from "@/features/earnings/calculator";
import { buildLocalCitySummary, presentJobForViewer } from "@/features/jobs/presenter";
import { evaluateWorkerJobMatch } from "@/features/matching/matcher";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db/store";
import type { MatchedJobView } from "@/types/domain";

export async function GET(request: Request) {
  const auth = await requireRole(["worker"]);
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const worker = db.workerProfiles.find((w) => w.userId === auth.ctx.user.id);
  if (!worker) {
    return NextResponse.json(
      { error: "Worker onboarding incomplete", code: "ONBOARDING_REQUIRED" },
      { status: 400 }
    );
  }

  const url = new URL(request.url);
  const skillFilter = url.searchParams.get("skill") || "";
  const search = (url.searchParams.get("search") || "").trim().toLowerCase();

  const availability = db.workerAvailability.find((a) => a.workerId === worker.id) ?? {
    workerId: worker.id,
    isAvailable: false,
    lastToggledAt: worker.updatedAt,
    availableFromHour: 7,
    availableToHour: 20,
  };

  const openJobsInCity = db.jobs.filter((job) => {
    if (!["open", "partially_filled"].includes(job.status)) return false;
    if (job.city.toLowerCase() !== worker.currentCity.toLowerCase()) return false;
    if (skillFilter && job.skillSlug !== skillFilter) return false;
    if (
      search &&
      !job.title.toLowerCase().includes(search) &&
      !job.locality.toLowerCase().includes(search) &&
      !job.description.toLowerCase().includes(search)
    ) {
      return false;
    }
    return true;
  });

  const matchedJobs: MatchedJobView[] = openJobsInCity
    .map((job) => {
      const match = evaluateWorkerJobMatch(
        worker,
        job,
        availability.isAvailable,
        db.bookings,
        db.jobs
      );
      const offer = db.jobOffers.find(
        (o) => o.jobId === job.id && o.workerId === worker.id
      );
      const booking = db.bookings.find(
        (b) => b.jobId === job.id && b.workerId === worker.id
      );
      return {
        job: presentJobForViewer(db, job, { role: "worker", workerId: worker.id }),
        match,
        offerStatus: offer?.status,
        booking,
      };
    })
    // Hide declined offers unless the user specifically searches
    .filter((item) => item.offerStatus !== "declined" || Boolean(search))
    .sort((a, b) => {
      if (b.match.score !== a.match.score) return b.match.score - a.match.score;
      return a.match.distanceKm - b.match.distanceKm;
    });

  const earnings = computeWorkerEarnings(db, worker.id);
  const activeBookingsCount = db.bookings.filter(
    (b) =>
      b.workerId === worker.id &&
      ["accepted", "confirmed", "in_progress"].includes(b.status)
  ).length;

  const localSummary = buildLocalCitySummary(
    db,
    worker.currentCity,
    worker.currentLocality
  );

  const unreadNotificationsCount = db.notifications.filter(
    (n) => n.userId === auth.ctx.user.id && !n.isRead
  ).length;

  return NextResponse.json({
    user: auth.ctx.user,
    workerProfile: worker,
    availability,
    stats: {
      todaysEarnings: earnings.summary.todayConfirmed,
      availableJobsCount: matchedJobs.filter((m) => m.job.spotsRemaining > 0).length,
      activeBookingsCount,
      unreadNotificationsCount,
    },
    matchedJobs,
    localSummary,
  });
}
