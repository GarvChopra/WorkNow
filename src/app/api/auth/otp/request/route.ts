import { NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_OTP_CODE, isValidPhone, normalizeIndianPhone } from "@/lib/auth";
import { getAppMode } from "@/lib/supabase/client";

const requestOtpSchema = z.object({
  phone: z.string().min(10).max(20),
  role: z.enum(["worker", "employer", "admin"]).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = requestOtpSchema.safeParse(body);
    if (!parsed.success || !isValidPhone(parsed.data.phone)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    const phone = normalizeIndianPhone(parsed.data.phone);
    const appMode = getAppMode();

    // In Demo Mode, clearly return demo OTP instructions instead of pretending SMS was sent
    if (appMode === "demo") {
      return NextResponse.json({
        ok: true,
        phone,
        appMode,
        demoOtp: DEMO_OTP_CODE,
        expiresInSeconds: 300,
        message: "Demo authentication mode active. Use OTP 123456.",
      });
    }

    return NextResponse.json(
      {
        error:
          "Production SMS OTP provider is not configured on this server. Set NEXT_PUBLIC_APP_MODE=demo for local development.",
      },
      { status: 501 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
