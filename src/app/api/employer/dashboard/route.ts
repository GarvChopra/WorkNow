import { NextResponse } from "next/server";
import { APPROVED_CATEGORY_SLUGS } from "@/config/categories";
import { presentBookingDetail, presentJobForViewer } from "@/features/jobs/presenter";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db/store";

export async function GET() {
  const auth = await requireRole(["employer"]);
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const employer = db.employerProfiles.find((e) => e.userId === auth.ctx.user.id);
  if (!employer) {
    return NextResponse.json(
      { error: "Employer onboarding incomplete", code: "ONBOARDING_REQUIRED" },
      { status: 400 }
    );
  }

  const viewer = { role: "employer" as const, employerId: employer.id };
  const myJobs = db.jobs
    .filter((j) => j.employerId === employer.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((j) => presentJobForViewer(db, j, viewer));

  const activeJobs = myJobs.filter((j) =>
    ["open", "partially_filled", "filled", "in_progress", "disputed"].includes(j.status)
  );
  const pastJobs = myJobs.filter((j) => ["completed", "cancelled"].includes(j.status));

  const myBookings = db.bookings
    .filter((b) => b.employerId === employer.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((b) => presentBookingDetail(db, b, viewer))
    .filter(Boolean);

  // Count currently online workers in employer's city by each of the 6 approved categories
  const availableWorkersBySkill = APPROVED_CATEGORY_SLUGS.map((slug) => {
    const count = db.workerProfiles.filter((w) => {
      const u = db.users.find((user) => user.id === w.userId);
      const avail = db.workerAvailability.find((a) => a.workerId === w.id);
      if (!u || u.isSuspended || !avail?.isAvailable) return false;
      if (w.currentCity.toLowerCase() !== employer.currentCity.toLowerCase()) return false;
      return w.primarySkill === slug || w.additionalSkills.includes(slug);
    }).length;
    return { skillSlug: slug, availableCount: count };
  });

  const unreadNotificationsCount = db.notifications.filter(
    (n) => n.userId === auth.ctx.user.id && !n.isRead
  ).length;

  return NextResponse.json({
    user: auth.ctx.user,
    employerProfile: employer,
    activeJobs,
    pastJobs,
    bookings: myBookings,
    availableWorkersBySkill,
    unreadNotificationsCount,
  });
}
