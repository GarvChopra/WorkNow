import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { mutateDb } from "@/lib/db/store";

const statusSchema = z.object({
  isSuspended: z.boolean(),
  reason: z.string().trim().max(240).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid suspension payload" }, { status: 400 });
    }

    await mutateDb((db) => {
      const user = db.users.find((u) => u.id === id);
      if (!user) throw new Error("User not found");
      if (user.role === "admin") {
        throw new Error("Admin accounts cannot be suspended via this endpoint");
      }
      user.isSuspended = parsed.data.isSuspended;
      user.suspensionReason = parsed.data.isSuspended ? parsed.data.reason : undefined;
      user.updatedAt = new Date().toISOString();
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update user status" },
      { status: 400 }
    );
  }
}
