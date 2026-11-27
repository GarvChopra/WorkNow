import { describe, expect, it } from "vitest";
import { computeAdminAnalytics } from "@/features/admin/analytics";
import {
  acceptJobAsWorker,
  confirmBookingAtomic,
  recordCompletionConfirmation,
  recordPaymentConfirmation,
} from "@/features/bookings/lifecycle";
import { computeWorkerEarnings } from "@/features/earnings/calculator";
import { evaluateWorkerJobMatch } from "@/features/matching/matcher";
import { buildWorkPassport } from "@/features/passport/builder";
import { createInitialSeedDatabase } from "@/lib/db/seedData";

describe("WorkNow Core Domain Logic", () => {
  it("matches eligible available workers deterministically by skill, distance, tools, and availability", () => {
    const db = createInitialSeedDatabase();
    const ramesh = db.workerProfiles.find((w) => w.id === "worker-ramesh")!;
    const furnitureJob = db.jobs.find((j) => j.id === "job-del-furniture")!;
    const electricJob = db.jobs.find((j) => j.id === "job-del-electric-pg")!;

    const matchGood = evaluateWorkerJobMatch(ramesh, furnitureJob, true, db.bookings, db.jobs);
    expect(matchGood.eligible).toBe(true);
    expect(matchGood.skillMatch).toBe("primary");
    expect(matchGood.withinRadius).toBe(true);
    expect(matchGood.toolsCompatible).toBe(true);
    expect(matchGood.score).toBeGreaterThanOrEqual(80);

    // Offline worker is not eligible for push matching
    const matchOffline = evaluateWorkerJobMatch(ramesh, furnitureJob, false, db.bookings, db.jobs);
    expect(matchOffline.eligible).toBe(false);

    // Unrelated skill (electrician) is ineligible for carpenter
    const matchWrongSkill = evaluateWorkerJobMatch(ramesh, electricJob, true, db.bookings, db.jobs);
    expect(matchWrongSkill.eligible).toBe(false);
    expect(matchWrongSkill.skillMatch).toBe("none");
  });

  it("prevents overbooking and duplicate worker acceptance atomically", () => {
    const db = createInitialSeedDatabase();
    // job-del-furniture requires exactly 1 worker
    const b1 = acceptJobAsWorker(db, "worker-ramesh", "job-del-furniture");
    expect(b1.status).toBe("accepted");

    // Duplicate acceptance by same worker fails
    expect(() => acceptJobAsWorker(db, "worker-ramesh", "job-del-furniture")).toThrow(
      /already accepted/i
    );

    // Second worker also accepts before confirmation
    const b2 = acceptJobAsWorker(db, "worker-sunil", "job-del-furniture");
    expect(b2.status).toBe("accepted");

    // Employer confirms first worker -> job becomes filled
    const confirmed = confirmBookingAtomic(db, b1.id);
    expect(confirmed.status).toBe("confirmed");
    expect(db.jobs.find((j) => j.id === "job-del-furniture")!.status).toBe("filled");

    // Attempting to confirm second worker exceeds workersRequired=1 -> blocked!
    expect(() => confirmBookingAtomic(db, b2.id)).toThrow(/Overbooking prevented/i);
  });

  it("executes full lifecycle (accept -> confirm -> complete -> paid) and separates pending vs confirmed earnings", () => {
    const db = createInitialSeedDatabase();
    const before = computeWorkerEarnings(db, "worker-ramesh");

    const booking = acceptJobAsWorker(db, "worker-ramesh", "job-del-furniture");
    confirmBookingAtomic(db, booking.id);

    // Mark completed -> creates pending payment (must NOT count in confirmed earnings yet!)
    recordCompletionConfirmation(db, booking.id, "employer");
    const whilePending = computeWorkerEarnings(db, "worker-ramesh");
    expect(whilePending.summary.pendingAmount).toBe(before.summary.pendingAmount + 650);
    expect(whilePending.summary.totalConfirmed).toBe(before.summary.totalConfirmed);

    // Confirm Cash/UPI payment -> moves into confirmed earnings
    recordPaymentConfirmation(db, booking.id, "employer", { method: "upi" });
    const afterPaid = computeWorkerEarnings(db, "worker-ramesh");
    expect(afterPaid.summary.pendingAmount).toBe(before.summary.pendingAmount);
    expect(afterPaid.summary.totalConfirmed).toBe(before.summary.totalConfirmed + 650);
    expect(afterPaid.summary.completedPaidJobsCount).toBe(
      before.summary.completedPaidJobsCount + 1
    );
  });

  it("preserves portable Work Passport history across Patna -> Delhi relocation and separates verified vs self-reported skills", () => {
    const db = createInitialSeedDatabase();
    const passport = buildWorkPassport(db, "worker-ramesh")!;
    expect(passport).not.toBeNull();
    expect(passport.workerCode).toBe("WN-DEL-1001");
    expect(passport.citiesWorked).toContain("Patna");
    expect(passport.citiesWorked).toContain("Delhi");

    const carpenterSkill = passport.skills.find((s) => s.skillSlug === "carpenter");
    const helperSkill = passport.skills.find((s) => s.skillSlug === "general_helper");
    expect(carpenterSkill?.verificationSource).toBe("verified");
    expect(helperSkill?.verificationSource).toBe("self_reported");
  });

  it("computes live admin analytics from actual stored records", () => {
    const db = createInitialSeedDatabase();
    const analytics = computeAdminAnalytics(db);
    expect(analytics.totalWorkers).toBe(3);
    expect(analytics.availableWorkers).toBe(3);
    expect(analytics.completedPaidAssignments).toBe(2);
    expect(analytics.totalConfirmedWagesPaid).toBe(1350);
    expect(analytics.repeatEmployersCount).toBe(2);
  });
});
