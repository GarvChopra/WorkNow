import { NextResponse } from "next/server";
import { z } from "zod";
import {
  DEMO_OTP_CODE,
  isValidPhone,
  normalizeIndianPhone,
} from "@/lib/auth";
import { generateId, mutateDb } from "@/lib/db/store";
import { setSessionCookie } from "@/lib/session";
import { getAppMode } from "@/lib/supabase/client";

const verifyOtpSchema = z.object({
  phone: z.string().min(10).max(20),
  otp: z.string().min(4).max(8),
  role: z.enum(["worker", "employer", "admin"]).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success || !isValidPhone(parsed.data.phone)) {
      return NextResponse.json(
        { error: "Invalid phone number or OTP format." },
        { status: 400 }
      );
    }

    const appMode = getAppMode();
    if (appMode === "demo" && parsed.data.otp.trim() !== DEMO_OTP_CODE) {
      return NextResponse.json(
        { error: `Invalid OTP. In Demo Mode, enter ${DEMO_OTP_CODE}.` },
        { status: 401 }
      );
    }

    const phone = normalizeIndianPhone(parsed.data.phone);
    const requestedRole = parsed.data.role;

    const result = await mutateDb((db) => {
      let user = db.users.find((u) => u.phone === phone);

      if (!user) {
        // Security: Admin role is NEVER publicly self-assignable!
        if (requestedRole === "admin") {
          return {
            error: "No authorized admin account found for this phone number.",
            status: 403 as const,
          };
        }
        const assignedRole = requestedRole === "employer" ? "employer" : "worker";
        const now = new Date().toISOString();
        user = {
          id: generateId(`user-${assignedRole}`),
          phone,
          fullName: "",
          role: assignedRole,
          preferredLanguage: "en",
          isOnboarded: false,
          isSuspended: false,
          createdAt: now,
          updatedAt: now,
        };
        db.users.push(user);
      } else {
        if (user.isSuspended) {
          return {
            error: user.suspensionReason
              ? `Account suspended: ${user.suspensionReason}`
              : "This account is suspended.",
            status: 403 as const,
          };
        }
        if (requestedRole === "admin" && user.role !== "admin") {
          return {
            error: "This phone number does not have admin access.",
            status: 403 as const,
          };
        }
      }

      return { user, status: 200 as const };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    await setSessionCookie({
      userId: result.user.id,
      role: result.user.role,
      phone: result.user.phone,
    });

    return NextResponse.json({
      user: result.user,
      needsOnboarding: !result.user.isOnboarded && result.user.role !== "admin",
    });
  } catch {
    return NextResponse.json({ error: "OTP verification failed" }, { status: 400 });
  }
}
