import { calculateDistanceKm } from "@/lib/geo";
import type {
  AppDatabase,
  Booking,
  Job,
  MatchExplanation,
  WorkerProfile,
} from "@/types/domain";

const ACTIVE_CONFLICT_STATUSES = new Set(["confirmed", "in_progress"]);

function parseTimeToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(":");
  const h = Number.parseInt(hStr || "0", 10);
  const m = Number.parseInt(mStr || "0", 10);
  return h * 60 + m;
}

/**
 * Checks whether two jobs overlap on the same calendar date.
 */
export function doJobsOverlapInTime(jobA: Job, jobB: Job): boolean {
  if (jobA.startDate !== jobB.startDate) return false;
  const startA = parseTimeToMinutes(jobA.startTime);
  const endA = startA + Math.ceil(jobA.durationHours * 60);
  const startB = parseTimeToMinutes(jobB.startTime);
  const endB = startB + Math.ceil(jobB.durationHours * 60);
  return startA < endB && startB < endA;
}

export function hasWorkerTimingConflict(
  workerId: string,
  targetJob: Job,
  allBookings: Booking[],
  allJobs: Job[],
  ignoreBookingId?: string
): boolean {
  const workerActiveBookings = allBookings.filter(
    (b) =>
      b.workerId === workerId &&
      b.id !== ignoreBookingId &&
      b.jobId !== targetJob.id &&
      ACTIVE_CONFLICT_STATUSES.has(b.status)
  );
  for (const booking of workerActiveBookings) {
    const bookedJob = allJobs.find((j) => j.id === booking.jobId);
    if (bookedJob && doJobsOverlapInTime(bookedJob, targetJob)) {
      return true;
    }
  }
  return false;
}

/**
 * Deterministic matching algorithm for WorkNow MVP v1.
 * Evaluates: Skill, Distance/City, Availability, Timing conflict, Wage compatibility, Tools required.
 * Intentionally deterministic (NO AI matching).
 */
export function evaluateWorkerJobMatch(
  worker: WorkerProfile,
  job: Job,
  isWorkerAvailable: boolean,
  allBookings: Booking[],
  allJobs: Job[]
): MatchExplanation {
  const reasons: string[] = [];

  // 1. Skill check
  const skillMatch: MatchExplanation["skillMatch"] =
    worker.primarySkill === job.skillSlug
      ? "primary"
      : worker.additionalSkills.includes(job.skillSlug)
        ? "additional"
        : "none";

  // 2. Distance check (Haversine)
  const distanceKm = calculateDistanceKm(
    worker.latitude,
    worker.longitude,
    job.latitude,
    job.longitude
  );
  const sameCity = worker.currentCity.toLowerCase() === job.city.toLowerCase();
  const withinRadius = sameCity && distanceKm <= worker.preferredRadiusKm;

  // 3. Tools check
  const toolsCompatible = !job.toolsRequired || worker.hasOwnTools;

  // 4. Wage compatibility (proportional to duration vs expected 8-hour daily wage, with 15% tolerance)
  const expectedProRatedWage = Math.round(
    (worker.expectedDailyWage / 8) * Math.min(job.durationHours, 8)
  );
  const wageCompatible = job.wagePerWorker >= Math.round(expectedProRatedWage * 0.85);

  // 5. Schedule overlap conflict check
  const timingConflict = hasWorkerTimingConflict(
    worker.id,
    job,
    allBookings,
    allJobs
  );

  // Scoring (0 - 100 deterministic breakdown)
  let score = 0;
  if (skillMatch === "primary") {
    score += 40;
    reasons.push("Primary skill match");
  } else if (skillMatch === "additional") {
    score += 28;
    reasons.push("Additional skill match");
  } else {
    reasons.push("Skill does not match");
  }

  if (withinRadius) {
    const proximityRatio = Math.max(0, 1 - distanceKm / Math.max(worker.preferredRadiusKm, 1));
    score += Math.round(15 + proximityRatio * 15); // 15..30 points
    reasons.push(`Within ${worker.preferredRadiusKm} km radius (${distanceKm} km)`);
  } else if (sameCity) {
    score += 5;
    reasons.push(`Outside preferred ${worker.preferredRadiusKm} km radius (${distanceKm} km)`);
  } else {
    reasons.push(`Different city (${job.city})`);
  }

  if (toolsCompatible) {
    score += 10;
    if (job.toolsRequired) reasons.push("Has required tools");
  } else {
    reasons.push("Job requires own tools");
  }

  if (wageCompatible) {
    score += 10;
    reasons.push("Meets expected wage");
  } else {
    reasons.push("Below expected hourly rate");
  }

  if (isWorkerAvailable) {
    score += 5;
  } else {
    reasons.push("Currently offline");
  }

  if (worker.verificationStatus === "verified") {
    score += 5;
  }

  if (timingConflict) {
    score = Math.max(0, score - 50);
    reasons.push("Conflicts with an existing confirmed booking");
  }

  const eligible =
    skillMatch !== "none" &&
    sameCity &&
    withinRadius &&
    toolsCompatible &&
    !timingConflict &&
    isWorkerAvailable;

  return {
    score: Math.min(100, score),
    distanceKm,
    skillMatch,
    withinRadius,
    wageCompatible,
    toolsCompatible,
    timingConflict,
    eligible,
    reasons,
  };
}

/**
 * Finds all eligible online workers for a newly posted job, ordered by deterministic score then proximity.
 */
export function findEligibleWorkersForJob(
  db: AppDatabase,
  job: Job
): Array<{ worker: WorkerProfile; match: MatchExplanation }> {
  const results: Array<{ worker: WorkerProfile; match: MatchExplanation }> = [];

  for (const worker of db.workerProfiles) {
    const user = db.users.find((u) => u.id === worker.userId);
    if (!user || user.isSuspended || !user.isOnboarded) continue;

    const avail = db.workerAvailability.find((a) => a.workerId === worker.id);
    const isAvailable = Boolean(avail?.isAvailable);

    const match = evaluateWorkerJobMatch(
      worker,
      job,
      isAvailable,
      db.bookings,
      db.jobs
    );

    if (match.eligible) {
      results.push({ worker, match });
    }
  }

  return results.sort((a, b) => {
    if (b.match.score !== a.match.score) return b.match.score - a.match.score;
    return a.match.distanceKm - b.match.distanceKm;
  });
}
