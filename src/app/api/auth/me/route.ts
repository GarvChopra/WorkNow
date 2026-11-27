import { NextResponse } from "next/server";
import { getCurrentAuthContext } from "@/lib/auth";
import { getAppMode } from "@/lib/supabase/client";

export async function GET() {
  const ctx = await getCurrentAuthContext();
  const appMode = getAppMode();

  if (!ctx) {
    return NextResponse.json({ user: null, appMode });
  }

  return NextResponse.json({
    user: ctx.user,
    workerProfile: ctx.workerProfile ?? null,
    employerProfile: ctx.employerProfile ?? null,
    appMode,
  });
}
