import { NextResponse } from "next/server";
import { z } from "zod";
import { APPROVED_CATEGORY_SLUGS } from "@/config/categories";
import { resolveCoordinates } from "@/config/locations";
import { requireRole } from "@/lib/auth";
import { generateId, mutateDb } from "@/lib/db/store";
import type { SkillCategory } from "@/types/domain";

const skillEnum = z.enum(APPROVED_CATEGORY_SLUGS as [SkillCategory, ...SkillCategory[]]);

const workerOnboardingSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  preferredLanguage: z.enum(["en", "hi"]).default("en"),
  primarySkill: skillEnum,
  additionalSkills: z.array(skillEnum).default([]),
  yearsOfExperience: z.coerce.number().int().min(0).max(60),
  currentCity: z.string().trim().min(2).max(60),
  currentLocality: z.string().trim().min(2).max(80),
  homeCity: z.string().trim().max(60).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  preferredRadiusKm: z.coerce.number().int().min(1).max(50).default(10),
  expectedDailyWage: z.coerce.number().int().min(100).max(10000),
  hasOwnTools: z.boolean().default(false),
  toolsList: z.array(z.string().trim().min(1).max(60)).default([]),
  profilePhotoUrl: z.string().trim().max(500).optional(),
  isAdultConfirmed: z.literal(true),
  locationConsentGranted: z.literal(true),
});

export async function POST(request: Request) {
  const auth = await requireRole(["worker"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = workerOnboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please complete all required worker onboarding fields (including 18+ and location consent).",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const coords =
      typeof data.latitude === "number" && typeof data.longitude === "number"
        ? { latitude: data.latitude, longitude: data.longitude }
        : resolveCoordinates(data.currentCity, data.currentLocality);

    const uniqueAdditional = Array.from(
      new Set(data.additionalSkills.filter((s) => s !== data.primarySkill))
    );

    const result = await mutateDb((db) => {
      const now = new Date().toISOString();
      const user = db.users.find((u) => u.id === auth.ctx.user.id);
      if (!user) throw new Error("User not found");

      user.fullName = data.fullName;
      user.preferredLanguage = data.preferredLanguage;
      user.isOnboarded = true;
      user.updatedAt = now;

      let profile = db.workerProfiles.find((w) => w.userId === user.id);
      if (!profile) {
        const nextNum = 1001 + db.workerProfiles.length;
        const cityPrefix = data.currentCity.slice(0, 3).toUpperCase();
        profile = {
          id: generateId("worker"),
          userId: user.id,
          workerCode: `WN-${cityPrefix}-${nextNum}`,
          primarySkill: data.primarySkill,
          additionalSkills: uniqueAdditional,
          yearsOfExperience: data.yearsOfExperience,
          currentCity: data.currentCity,
          currentLocality: data.currentLocality,
          homeCity: data.homeCity || data.currentCity,
          latitude: coords.latitude,
          longitude: coords.longitude,
          preferredRadiusKm: data.preferredRadiusKm,
          expectedDailyWage: data.expectedDailyWage,
          hasOwnTools: data.hasOwnTools,
          toolsList: data.hasOwnTools ? data.toolsList : [],
          profilePhotoUrl: data.profilePhotoUrl || undefined,
          verificationStatus: "unverified", // Never mark unverified worker as verified
          isAdultConfirmed: true,
          locationConsentGranted: true,
          createdAt: now,
          updatedAt: now,
        };
        db.workerProfiles.push(profile);
        db.workerAvailability.push({
          workerId: profile.id,
          isAvailable: true,
          lastToggledAt: now,
          availableFromHour: 7,
          availableToHour: 20,
        });
      } else {
        profile.primarySkill = data.primarySkill;
        profile.additionalSkills = uniqueAdditional;
        profile.yearsOfExperience = data.yearsOfExperience;
        profile.currentCity = data.currentCity;
        profile.currentLocality = data.currentLocality;
        profile.latitude = coords.latitude;
        profile.longitude = coords.longitude;
        profile.preferredRadiusKm = data.preferredRadiusKm;
        profile.expectedDailyWage = data.expectedDailyWage;
        profile.hasOwnTools = data.hasOwnTools;
        profile.toolsList = data.hasOwnTools ? data.toolsList : [];
        profile.profilePhotoUrl = data.profilePhotoUrl || profile.profilePhotoUrl;
        profile.isAdultConfirmed = true;
        profile.locationConsentGranted = true;
        profile.updatedAt = now;
      }

      // Sync worker_skills table preserving any previously verified skills
      const existingSkills = db.workerSkills.filter((ws) => ws.workerId === profile!.id);
      const desiredSlugs: SkillCategory[] = [data.primarySkill, ...uniqueAdditional];
      db.workerSkills = db.workerSkills.filter(
        (ws) => ws.workerId !== profile!.id || desiredSlugs.includes(ws.skillSlug)
      );

      for (const slug of desiredSlugs) {
        const existing = existingSkills.find((ws) => ws.skillSlug === slug);
        if (existing) {
          existing.isPrimary = slug === data.primarySkill;
        } else {
          db.workerSkills.push({
            id: generateId("ws"),
            workerId: profile.id,
            skillSlug: slug,
            isPrimary: slug === data.primarySkill,
            verificationSource: "self_reported",
          });
        }
      }

      return { user, workerProfile: profile };
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Worker onboarding failed" },
      { status: 400 }
    );
  }
}
