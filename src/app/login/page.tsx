"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, KeyRound, Phone, ShieldAlert } from "lucide-react";
import { Suspense, useState } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import { LanguageButton, usePresentationMode } from "@/components/worknow-ui/presentation";
import { authApi } from "@/services/api";
import type { UserRole } from "@/types/domain";

function LoginForm() {
  const searchParams = useSearchParams();
  const requestedRole = searchParams.get("role");
  const fixedRole = requestedRole === "worker" || requestedRole === "employer" || requestedRole === "admin"
    ? requestedRole : undefined;
  return <LoginFormFields key={fixedRole ?? "choose-role"} fixedRole={fixedRole} />;
}

function LoginFormFields({ fixedRole }: { fixedRole?: UserRole }) {
  const router = useRouter();
  const { tr } = useLanguage();
  const demo = usePresentationMode() === "demo";
  const [role, setRole] = useState<UserRole>(fixedRole ?? "worker");
  const [phone, setPhone] = useState(
    demo ? (role === "admin" ? "9999000001" : role === "employer" ? "9811002001" : "9811001001") : ""
  );
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [demoHint, setDemoHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.requestOtp(phone, role);
      if (res.demoOtp) {
        setDemoHint(`Demo Mode OTP: ${res.demoOtp}`);
        setOtp(res.demoOtp);
      }
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.verifyOtp(phone, otp, role);
      if (res.user.role === "admin") {
        router.push("/admin");
      } else if (res.needsOnboarding) {
        router.push(
          res.user.role === "employer" ? "/onboarding/employer" : "/onboarding/worker"
        );
      } else {
        router.push(res.user.role === "employer" ? "/employer" : "/worker");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-white px-4 py-6">
      <div className="mx-auto max-w-md">
        <div className="mb-3 flex justify-end"><LanguageButton /></div>
        {demo && <p className="mb-3 rounded-xl bg-[#EAF6EC] p-3 text-sm text-[#126930]">{tr("demoBanner")}</p>}
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[#64748B]"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />{tr("back")}
        </Link>

        <h1 className="mt-4 text-2xl font-bold text-[#17211B]">
          {role === "admin"
            ? tr("adminSignIn")
            : role === "employer"
              ? tr("employerSignIn")
              : tr("workerSignIn")}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {tr("signInHelp")}
        </p>

        {!fixedRole && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={role === "worker"}
              onClick={() => {
                setRole("worker");
                setStep("phone");
              }}
              className={`h-11 rounded-xl border text-sm font-semibold ${
                role === "worker"
                  ? "border-[#16803C] bg-[#EAF6EC] text-[#16803C]"
                  : "border-[#E5E7EB] text-[#64748B]"
              }`}
            >
              {tr("workerRole")}
            </button>
            <button
              type="button"
              aria-pressed={role === "employer"}
              onClick={() => {
                setRole("employer");
                setStep("phone");
              }}
              className={`h-11 rounded-xl border text-sm font-semibold ${
                role === "employer"
                  ? "border-[#16803C] bg-[#EAF6EC] text-[#16803C]"
                  : "border-[#E5E7EB] text-[#64748B]"
              }`}
            >
              {tr("employerRole")}
            </button>
          </div>
        )}

        {role === "admin" && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              {tr("adminPhoneHelp")}
            </span>
          </div>
        )}

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {step === "phone" ? (
          <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-phone" className="block text-sm font-medium text-[#17211B]">
                {tr("mobile")}
              </label>
              <div className="mt-1.5 flex items-center rounded-xl border border-[#E5E7EB] px-3">
                <Phone className="h-4 w-4 text-[#64748B]" />
                <span className="ml-2 text-sm font-medium text-[#64748B]">+91</span>
                <input
                  id="login-phone"
                  type="tel"
                  autoComplete="tel-national"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9811001001"
                  className="h-12 w-full bg-transparent px-2 text-base text-[#17211B] outline-none"
                />
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                {tr("mobileHelp")}
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl bg-[#16803C] text-base font-semibold text-white disabled:opacity-50"
            >
              {tr(loading ? "sendingCode" : "sendCode")}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            {demoHint && (
              <div className="rounded-xl bg-[#EAF6EC] p-3 text-xs font-medium text-[#16803C]">
                {demoHint}
              </div>
            )}

            <div>
              <label htmlFor="login-otp" className="block text-sm font-medium text-[#17211B]">
                {tr("enterOtp")}
              </label>
              <div className="mt-1.5 flex items-center rounded-xl border border-[#E5E7EB] px-3">
                <KeyRound className="h-4 w-4 text-[#64748B]" />
                <input
                  id="login-otp"
                  type="text"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                  className="h-12 w-full bg-transparent px-2 text-lg tracking-widest text-[#17211B] outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl bg-[#16803C] text-base font-semibold text-white disabled:opacity-50"
            >
              {tr(loading ? "verifying" : "verifyOtp")}
            </button>

            <button
              type="button"
              onClick={() => setStep("phone")}
              className="h-11 w-full rounded-xl border border-[#E5E7EB] text-sm font-medium text-[#64748B]"
            >
              {tr("changePhone")}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#64748B]">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
