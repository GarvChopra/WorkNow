import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { generateId, getDb, mutateDb } from "@/lib/db/store";

const createDisputeSchema = z.object({
  bookingId: z.string().optional(),
  jobId: z.string().optional(),
  targetUserId: z.string().optional(),
  category: z.enum(["payment", "safety", "no_show", "fraud", "misconduct", "other"]),
  description: z.string().trim().min(5).max(600),
});

export async function GET() {
  const auth = await requireRole(["worker", "employer", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const disputes =
    auth.ctx.user.role === "admin"
      ? db.disputes
      : db.disputes.filter(
          (d) =>
            d.raisedBy === auth.ctx.user.id || d.targetUserId === auth.ctx.user.id
        );

  return NextResponse.json({ disputes });
}

export async function POST(request: Request) {
  const auth = await requireRole(["worker", "employer"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = createDisputeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a clear description (min 5 characters)." },
        { status: 400 }
      );
    }

    const dispute = await mutateDb((db) => {
      const now = new Date().toISOString();
      const record = {
        id: generateId("disp"),
        bookingId: parsed.data.bookingId,
        jobId: parsed.data.jobId,
        raisedBy: auth.ctx.user.id,
        targetUserId: parsed.data.targetUserId,
        category: parsed.data.category,
        description: parsed.data.description,
        status: "open" as const,
        createdAt: now,
        updatedAt: now,
      };
      db.disputes.unshift(record);
      return record;
    });

    return NextResponse.json({ dispute }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not file report" }, { status: 400 });
  }
}
