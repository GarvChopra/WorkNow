import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db/store";

export async function GET(request: Request) {
  const auth = await requireRole(["employer", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const url = new URL(request.url);
  const city = url.searchParams.get("city");
  const skill = url.searchParams.get("skill");
  const availableOnly = url.searchParams.get("availableOnly") === "true";

  const workers = db.workerProfiles
    .map((w) => {
      const user = db.users.find((u) => u.id === w.userId);
      if (!user || user.isSuspended || !user.isOnboarded) return null;

      const avail = db.workerAvailability.find((a) => a.workerId === w.id);
      const isAvailable = Boolean(avail?.isAvailable);

      if (city && w.currentCity.toLowerCase() !== city.toLowerCase()) return null;
      if (skill && w.primarySkill !== skill && !w.additionalSkills.includes(skill as never)) {
        return null;
      }
      if (availableOnly && !isAvailable) return null;

      const completedCount = db.bookings.filter(
        (b) => b.workerId === w.id && ["completed", "payment_pending", "paid"].includes(b.status)
      ).length;

      const skills = db.workerSkills.filter((ws) => ws.workerId === w.id);

      return {
        id: w.id,
        workerCode: w.workerCode,
        fullName: user.fullName,
        primarySkill: w.primarySkill,
        additionalSkills: w.additionalSkills,
        skills,
        yearsOfExperience: w.yearsOfExperience,
        currentCity: w.currentCity,
        currentLocality: w.currentLocality,
        expectedDailyWage: w.expectedDailyWage,
        hasOwnTools: w.hasOwnTools,
        verificationStatus: w.verificationStatus,
        isAvailable,
        completedAssignments: completedCount,
      };
    })
    .filter(Boolean);

  return NextResponse.json({ workers });
}
