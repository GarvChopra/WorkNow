import { NextResponse } from "next/server";
import { z } from "zod";
import { APPROVED_CATEGORY_SLUGS, getCategoryLabel } from "@/config/categories";
import { resolveCoordinates } from "@/config/locations";
import { addNotification } from "@/features/bookings/lifecycle";
import { presentJobForViewer } from "@/features/jobs/presenter";
import { findEligibleWorkersForJob } from "@/features/matching/matcher";
import { requireRole } from "@/lib/auth";
import { generateId, getDb, mutateDb } from "@/lib/db/store";
import type { Job, SkillCategory } from "@/types/domain";

const skillEnum = z.enum(APPROVED_CATEGORY_SLUGS as [SkillCategory, ...SkillCategory[]]);

const createJobSchema = z.object({
  skillSlug: skillEnum,
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(1200),
  workersRequired: z.coerce.number().int().min(1).max(50).default(1),
  city: z.string().trim().min(2).max(60),
  locality: z.string().trim().min(2).max(80),
  approximateArea: z.string().trim().min(2).max(160),
  privateWorksiteAddress: z.string().trim().min(5).max(300),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  durationHours: z.coerce.number().min(1).max(24),
  wagePerWorker: z.coerce.number().int().min(100).max(25000),
  toolsRequired: z.boolean().default(false),
  toolsDescription: z.string().trim().max(240).optional(),
  paymentMethod: z.enum(["cash", "upi", "cash_or_upi"]).default("cash_or_upi"),
  paymentTimeline: z.enum(["same_day", "next_day", "weekly"]).default("same_day"),
  safetyRequirements: z.string().trim().max(400).optional(),
});

export async function GET(request: Request) {
  const auth = await requireRole(["worker", "employer", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const url = new URL(request.url);
  const city = url.searchParams.get("city");
  const skill = url.searchParams.get("skill");
  const mine = url.searchParams.get("mine") === "true";

  const viewer = {
    role: auth.ctx.user.role,
    workerId: auth.ctx.workerProfile?.id,
    employerId: auth.ctx.employerProfile?.id,
  };

  let jobs = [...db.jobs];
  if (mine && auth.ctx.employerProfile) {
    jobs = jobs.filter((j) => j.employerId === auth.ctx.employerProfile!.id);
  }
  if (city) {
    jobs = jobs.filter((j) => j.city.toLowerCase() === city.toLowerCase());
  }
  if (skill) {
    jobs = jobs.filter((j) => j.skillSlug === skill);
  }

  jobs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({
    jobs: jobs.map((j) => presentJobForViewer(db, j, viewer)),
  });
}

export async function POST(request: Request) {
  const auth = await requireRole(["employer", "admin"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = createJobSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check all work requirement fields.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const coords = resolveCoordinates(data.city, data.locality);

    const result = await mutateDb((db) => {
      const employer = db.employerProfiles.find((e) => e.userId === auth.ctx.user.id);
      if (!employer) {
        throw new Error("Complete employer onboarding before posting work.");
      }

      const now = new Date().toISOString();
      const job: Job = {
        id: generateId("job"),
        employerId: employer.id,
        skillSlug: data.skillSlug,
        title: data.title,
        description: data.description,
        workersRequired: data.workersRequired,
        city: data.city,
        locality: data.locality,
        approximateArea: data.approximateArea,
        privateWorksiteAddress: data.privateWorksiteAddress,
        latitude: coords.latitude,
        longitude: coords.longitude,
        startDate: data.startDate,
        startTime: data.startTime,
        durationHours: data.durationHours,
        wagePerWorker: data.wagePerWorker,
        toolsRequired: data.toolsRequired,
        toolsDescription: data.toolsRequired ? data.toolsDescription : undefined,
        paymentMethod: data.paymentMethod,
        paymentTimeline: data.paymentTimeline,
        safetyRequirements: data.safetyRequirements || undefined,
        status: "open",
        isDemo: false,
        createdAt: now,
        updatedAt: now,
      };
      db.jobs.unshift(job);

      // Run deterministic matcher & send targeted offers/notifications ONLY to eligible online workers
      const eligible = findEligibleWorkersForJob(db, job);
      const topMatches = eligible.slice(0, Math.max(10, job.workersRequired * 4));

      for (const { worker, match } of topMatches) {
        db.jobOffers.unshift({
          id: generateId("offer"),
          jobId: job.id,
          workerId: worker.id,
          matchScore: match.score,
          distanceKm: match.distanceKm,
          source: "auto_match",
          status: "offer_received",
          createdAt: now,
        });

        addNotification(db, {
          userId: worker.userId,
          type: "new_work_offer",
          titleEn: `New ${getCategoryLabel(job.skillSlug, "en")} work (${match.distanceKm} km)`,
          titleHi: `नया ${getCategoryLabel(job.skillSlug, "hi")} काम (${match.distanceKm} किमी)`,
          bodyEn: `${job.title} • ${job.durationHours}h • ₹${job.wagePerWorker} in ${job.locality}, ${job.city}.`,
          bodyHi: `${job.title} • ${job.durationHours} घंटे • ₹${job.wagePerWorker}, ${job.locality}, ${job.city}।`,
          relatedJobId: job.id,
        });
      }

      return {
        job: presentJobForViewer(db, job, {
          role: auth.ctx.user.role,
          employerId: employer.id,
        }),
        matchedWorkersCount: topMatches.length,
      };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not post work requirement" },
      { status: 400 }
    );
  }
}
