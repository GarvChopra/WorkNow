import { NextResponse } from "next/server";
import { computeWorkerEarnings } from "@/features/earnings/calculator";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db/store";

export async function GET() {
  const auth = await requireRole(["worker"]);
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const worker = db.workerProfiles.find((w) => w.userId === auth.ctx.user.id);
  if (!worker) {
    return NextResponse.json({ error: "Worker profile not found" }, { status: 404 });
  }

  const data = computeWorkerEarnings(db, worker.id);
  return NextResponse.json(data);
}
