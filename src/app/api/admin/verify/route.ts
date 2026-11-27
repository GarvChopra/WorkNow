import { NextResponse } from "next/server";
import { z } from "zod";
import { APPROVED_CATEGORY_SLUGS } from "@/config/categories";
import { addNotification } from "@/features/bookings/lifecycle";
import { requireRole } from "@/lib/auth";
import { generateId, mutateDb } from "@/lib/db/store";
import type { SkillCategory } from "@/types/domain";

const skillEnum = z.enum(APPROVED_CATEGORY_SLUGS as [SkillCategory, ...SkillCategory[]]);

const verifySchema = z.object({
  targetType: z.enum(["worker", "employer", "worker_skill"]),
  targetId: z.string().min(1),
  status: z.enum(["verified", "rejected", "pending", "unverified"]),
  skillSlug: skillEnum.optional(),
  notes: z.string().trim().max(300).optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireRole(["admin"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification request" }, { status: 400 });
    }

    const { targetType, targetId, status, skillSlug, notes } = parsed.data;

    await mutateDb((db) => {
      const now = new Date().toISOString();
      let subjectUserId = "";

      if (targetType === "worker") {
        const worker = db.workerProfiles.find((w) => w.id === targetId);
        if (!worker) throw new Error("Worker not found");
        worker.verificationStatus = status;
        worker.updatedAt = now;
        subjectUserId = worker.userId;
      } else if (targetType === "employer") {
        const employer = db.employerProfiles.find((e) => e.id === targetId);
        if (!employer) throw new Error("Employer not found");
        employer.verificationStatus = status;
        employer.updatedAt = now;
        subjectUserId = employer.userId;
      } else if (targetType === "worker_skill") {
        if (!skillSlug) throw new Error("skillSlug is required for skill verification");
        const worker = db.workerProfiles.find((w) => w.id === targetId);
        if (!worker) throw new Error("Worker not found");
        subjectUserId = worker.userId;

        let ws = db.workerSkills.find(
          (s) => s.workerId === worker.id && s.skillSlug === skillSlug
        );
        if (!ws) {
          ws = {
            id: generateId("ws"),
            workerId: worker.id,
            skillSlug,
            isPrimary: worker.primarySkill === skillSlug,
            verificationSource: status === "verified" ? "verified" : "self_reported",
            verifiedBy: status === "verified" ? auth.ctx.user.id : undefined,
            verifiedAt: status === "verified" ? now : undefined,
          };
          db.workerSkills.push(ws);
        } else {
          ws.verificationSource = status === "verified" ? "verified" : "self_reported";
          ws.verifiedBy = status === "verified" ? auth.ctx.user.id : undefined;
          ws.verifiedAt = status === "verified" ? now : undefined;
        }
      }

      db.verificationRecords.unshift({
        id: generateId("ver"),
        subjectUserId,
        subjectType: targetType,
        skillSlug,
        status,
        reviewedBy: auth.ctx.user.id,
        notes,
        createdAt: now,
      });

      if (subjectUserId) {
        addNotification(db, {
          userId: subjectUserId,
          type: "verification_updated",
          titleEn: `Verification status updated: ${status}`,
          titleHi: `सत्यापन स्थिति अपडेट हुई: ${status}`,
          bodyEn:
            targetType === "worker_skill"
              ? `Your ${skillSlug} skill verification is now ${status}.`
              : `Your profile verification status is now ${status}.`,
          bodyHi:
            targetType === "worker_skill"
              ? `आपका ${skillSlug} कौशल सत्यापन अब ${status} है।`
              : `आपकी प्रोफ़ाइल सत्यापन स्थिति अब ${status} है।`,
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification update failed" },
      { status: 400 }
    );
  }
}
