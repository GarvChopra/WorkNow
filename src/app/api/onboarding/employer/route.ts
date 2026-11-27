import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveCoordinates } from "@/config/locations";
import { requireRole } from "@/lib/auth";
import { generateId, mutateDb } from "@/lib/db/store";

const employerOnboardingSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  preferredLanguage: z.enum(["en", "hi"]).default("en"),
  businessName: z.string().trim().max(100).optional(),
  employerType: z.enum([
    "individual",
    "contractor",
    "local_business",
    "shopkeeper",
    "property_manager",
    "event_organiser",
  ]),
  currentCity: z.string().trim().min(2).max(60),
  currentLocality: z.string().trim().min(2).max(80),
});

export async function POST(request: Request) {
  const auth = await requireRole(["employer"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = employerOnboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please complete all required employer fields.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const coords = resolveCoordinates(data.currentCity, data.currentLocality);

    const result = await mutateDb((db) => {
      const now = new Date().toISOString();
      const user = db.users.find((u) => u.id === auth.ctx.user.id);
      if (!user) throw new Error("User not found");

      user.fullName = data.fullName;
      user.preferredLanguage = data.preferredLanguage;
      user.isOnboarded = true;
      user.updatedAt = now;

      let profile = db.employerProfiles.find((e) => e.userId === user.id);
      if (!profile) {
        profile = {
          id: generateId("employer"),
          userId: user.id,
          businessName: data.businessName || undefined,
          employerType: data.employerType,
          currentCity: data.currentCity,
          currentLocality: data.currentLocality,
          latitude: coords.latitude,
          longitude: coords.longitude,
          verificationStatus: "unverified",
          createdAt: now,
          updatedAt: now,
        };
        db.employerProfiles.push(profile);
      } else {
        profile.businessName = data.businessName || undefined;
        profile.employerType = data.employerType;
        profile.currentCity = data.currentCity;
        profile.currentLocality = data.currentLocality;
        profile.latitude = coords.latitude;
        profile.longitude = coords.longitude;
        profile.updatedAt = now;
      }

      return { user, employerProfile: profile };
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Employer onboarding failed" },
      { status: 400 }
    );
  }
}
