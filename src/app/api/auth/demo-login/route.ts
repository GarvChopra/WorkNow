import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/store";
import { setSessionCookie } from "@/lib/session";
import { getAppMode } from "@/lib/supabase/client";

const DEMO_ACCOUNT_MAP: Record<string, string> = {
  worker_ramesh: "user-worker-ramesh",
  worker_sunil: "user-worker-sunil",
  worker_ajay: "user-worker-ajay",
  employer_sharma: "user-employer-sharma",
  employer_anita: "user-employer-anita",
  admin: "user-admin-ops",
};

const demoLoginSchema = z.object({
  accountKey: z.enum([
    "worker_ramesh",
    "worker_sunil",
    "worker_ajay",
    "employer_sharma",
    "employer_anita",
    "admin",
  ]),
});

export async function POST(request: Request) {
  if (getAppMode() !== "demo") {
    return NextResponse.json(
      { error: "Demo login is disabled outside Demo Mode." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = demoLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid demo account key." }, { status: 400 });
    }

    const db = await getDb();
    const userId = DEMO_ACCOUNT_MAP[parsed.data.accountKey];
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      return NextResponse.json({ error: "Demo account not found." }, { status: 404 });
    }
    if (user.isSuspended) {
      return NextResponse.json(
        { error: "This demo account is currently suspended by admin." },
        { status: 403 }
      );
    }

    await setSessionCookie({
      userId: user.id,
      role: user.role,
      phone: user.phone,
    });

    return NextResponse.json({ user, needsOnboarding: !user.isOnboarded });
  } catch {
    return NextResponse.json({ error: "Demo login failed" }, { status: 400 });
  }
}
