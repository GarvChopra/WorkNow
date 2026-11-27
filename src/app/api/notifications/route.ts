import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getDb, mutateDb } from "@/lib/db/store";

export async function GET() {
  const auth = await requireRole(["worker", "employer", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await getDb();
  const notifications = db.notifications
    .filter((n) => n.userId === auth.ctx.user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 50);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return NextResponse.json({ notifications, unreadCount });
}

const patchNotifSchema = z.object({
  notificationId: z.string().optional(),
  markAllRead: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireRole(["worker", "employer", "admin"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = patchNotifSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    await mutateDb((db) => {
      for (const notif of db.notifications) {
        if (notif.userId !== auth.ctx.user.id) continue;
        if (parsed.data.markAllRead || notif.id === parsed.data.notificationId) {
          notif.isRead = true;
        }
      }
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update notifications" }, { status: 400 });
  }
}
