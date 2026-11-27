import { NextResponse } from "next/server";
import { computeAdminAnalytics } from "@/features/admin/analytics";
import { presentBookingDetail, presentJobForViewer } from "@/features/jobs/presenter";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db/store";

export async function GET() {
  const auth = await requireRole(["admin"]);
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const analytics = computeAdminAnalytics(db);

  const workers = db.workerProfiles.map((w) => {
    const user = db.users.find((u) => u.id === w.userId);
    const avail = db.workerAvailability.find((a) => a.workerId === w.id);
    const skills = db.workerSkills.filter((ws) => ws.workerId === w.id);
    const completedPaid = db.paymentRecords.filter(
      (p) => p.workerId === w.id && p.status === "confirmed"
    );
    return {
      ...w,
      fullName: user?.fullName ?? "Unknown",
      phone: user?.phone ?? "",
      isSuspended: user?.isSuspended ?? false,
      suspensionReason: user?.suspensionReason,
      isAvailable: avail?.isAvailable ?? false,
      skills,
      completedPaidCount: completedPaid.length,
      totalConfirmedEarnings: completedPaid.reduce((sum, p) => sum + p.amount, 0),
    };
  });

  const employers = db.employerProfiles.map((e) => {
    const user = db.users.find((u) => u.id === e.userId);
    const postedJobsCount = db.jobs.filter((j) => j.employerId === e.id).length;
    return {
      ...e,
      fullName: user?.fullName ?? "Unknown",
      phone: user?.phone ?? "",
      isSuspended: user?.isSuspended ?? false,
      suspensionReason: user?.suspensionReason,
      postedJobsCount,
    };
  });

  const jobs = db.jobs
    .map((j) => presentJobForViewer(db, j, { role: "admin" }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const bookings = db.bookings
    .map((b) => presentBookingDetail(db, b, { role: "admin" }))
    .filter(Boolean);

  const disputes = db.disputes.map((d) => {
    const raisedByUser = db.users.find((u) => u.id === d.raisedBy);
    const targetUser = d.targetUserId
      ? db.users.find((u) => u.id === d.targetUserId)
      : undefined;
    return {
      ...d,
      raisedByName: raisedByUser?.fullName ?? d.raisedBy,
      raisedByRole: raisedByUser?.role ?? "worker",
      targetUserName: targetUser?.fullName ?? null,
    };
  });

  return NextResponse.json({
    analytics,
    workers,
    employers,
    jobs,
    bookings,
    disputes,
    categories: db.skills,
    verificationRecords: db.verificationRecords.slice(0, 30),
  });
}
