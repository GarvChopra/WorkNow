import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { mutateDb } from "@/lib/db/store";

const availabilitySchema = z.object({
  isAvailable: z.boolean(),
});

export async function PATCH(request: Request) {
  const auth = await requireRole(["worker"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = availabilitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid availability state" }, { status: 400 });
    }

    const updated = await mutateDb((db) => {
      const worker = db.workerProfiles.find((w) => w.userId === auth.ctx.user.id);
      if (!worker) throw new Error("Complete worker onboarding first.");

      const now = new Date().toISOString();
      let avail = db.workerAvailability.find((a) => a.workerId === worker.id);
      if (!avail) {
        avail = {
          workerId: worker.id,
          isAvailable: parsed.data.isAvailable,
          lastToggledAt: now,
          availableFromHour: 7,
          availableToHour: 20,
        };
        db.workerAvailability.push(avail);
      } else {
        avail.isAvailable = parsed.data.isAvailable;
        avail.lastToggledAt = now;
      }
      return { availability: avail, workerProfile: worker };
    });

    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update availability" },
      { status: 400 }
    );
  }
}
