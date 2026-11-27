import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveCoordinates } from "@/config/locations";
import { buildLocalCitySummary } from "@/features/jobs/presenter";
import { requireRole } from "@/lib/auth";
import { mutateDb } from "@/lib/db/store";

const locationSchema = z.object({
  city: z.string().trim().min(2).max(60),
  locality: z.string().trim().min(2).max(80),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  preferredRadiusKm: z.coerce.number().int().min(1).max(50).optional(),
});

/**
 * Powers New City Mode: updates worker's active city & locality without creating
 * a new account, preserving Work Passport, verified skills, and work history.
 */
export async function PATCH(request: Request) {
  const auth = await requireRole(["worker"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = locationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please provide a valid city and locality." }, { status: 400 });
    }

    const { city, locality, latitude, longitude, preferredRadiusKm } = parsed.data;
    const coords =
      typeof latitude === "number" && typeof longitude === "number"
        ? { latitude, longitude }
        : resolveCoordinates(city, locality);

    const result = await mutateDb((db) => {
      const worker = db.workerProfiles.find((w) => w.userId === auth.ctx.user.id);
      if (!worker) throw new Error("Worker profile not found. Complete onboarding first.");

      worker.currentCity = city;
      worker.currentLocality = locality;
      worker.latitude = coords.latitude;
      worker.longitude = coords.longitude;
      if (preferredRadiusKm) {
        worker.preferredRadiusKm = preferredRadiusKm;
      }
      worker.updatedAt = new Date().toISOString();

      const localSummary = buildLocalCitySummary(db, city, locality);
      return { workerProfile: worker, localSummary };
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update location" },
      { status: 400 }
    );
  }
}
