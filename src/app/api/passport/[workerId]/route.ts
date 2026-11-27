import { NextResponse } from "next/server";
import { buildWorkPassport } from "@/features/passport/builder";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ workerId: string }> }
) {
  const auth = await requireRole(["worker", "employer", "admin"]);
  if (!auth.ok) return auth.response;

  const { workerId } = await context.params;
  const db = await getDb();

  const resolvedId =
    workerId === "me" && auth.ctx.workerProfile
      ? auth.ctx.workerProfile.id
      : workerId;

  const passport = buildWorkPassport(db, resolvedId);
  if (!passport) {
    return NextResponse.json({ error: "Work Passport not found" }, { status: 404 });
  }

  return NextResponse.json({ passport });
}
