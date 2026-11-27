import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/store";
import { getSessionFromCookies } from "@/lib/session";
import type { EmployerProfile, User, UserRole, WorkerProfile } from "@/types/domain";

export const DEMO_OTP_CODE = "123456";

export interface AuthContext {
  user: User;
  workerProfile?: WorkerProfile;
  employerProfile?: EmployerProfile;
}

export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+${digits}`;
  }
  if (input.startsWith("+") && digits.length >= 10 && digits.length <= 15) {
    return `+${digits}`;
  }
  return `+91${digits.slice(-10)}`;
}

export function isValidPhone(input: string): boolean {
  const digits = input.replace(/\D/g, "");
  return digits.length === 10 || (digits.length === 12 && digits.startsWith("91"));
}

export async function getCurrentAuthContext(): Promise<AuthContext | null> {
  const session = await getSessionFromCookies();
  if (!session) return null;

  const db = await getDb();
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) return null;

  const workerProfile =
    user.role === "worker"
      ? db.workerProfiles.find((w) => w.userId === user.id)
      : undefined;
  const employerProfile =
    user.role === "employer"
      ? db.employerProfiles.find((e) => e.userId === user.id)
      : undefined;

  return { user, workerProfile, employerProfile };
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<{ ok: true; ctx: AuthContext } | { ok: false; response: NextResponse }> {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required", code: "UNAUTHORIZED" },
        { status: 401 }
      ),
    };
  }
  if (ctx.user.isSuspended) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: ctx.user.suspensionReason
            ? `Account suspended: ${ctx.user.suspensionReason}`
            : "Account is currently suspended. Contact WorkNow support.",
          code: "ACCOUNT_SUSPENDED",
        },
        { status: 403 }
      ),
    };
  }
  if (!allowedRoles.includes(ctx.user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Insufficient permissions for this action", code: "FORBIDDEN" },
        { status: 403 }
      ),
    };
  }
  return { ok: true, ctx };
}
