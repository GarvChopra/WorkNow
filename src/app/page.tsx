"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  HardHat,
  Languages,
  MapPin,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useState } from "react";
import { APPROVED_CATEGORIES } from "@/config/categories";
import { usePresentationMode } from "@/components/worknow-ui/presentation";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { useLanguage } from "@/hooks/useLanguage";
import { authApi } from "@/services/api";

export default function WelcomePage() {
  const { lang, toggleLang, tr } = useLanguage();
  const router = useRouter();
  const demo = usePresentationMode() === "demo";
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function quickDemo(
    accountKey: "worker_ramesh" | "worker_sunil" | "employer_sharma" | "employer_anita" | "admin",
    targetPath: string
  ) {
    setBusyKey(accountKey);
    setError(null);
    try {
      await authApi.demoLogin(accountKey);
      router.push(targetPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
      setBusyKey(null);
    }
  }

  return (
    <main className="min-h-screen bg-white">
      {demo && <div className="bg-[#EAF6EC] px-4 py-2 text-center text-xs font-medium text-[#126930]">
        {tr("demoBanner")}
      </div>}

      <div className="mx-auto max-w-lg px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16803C] text-white font-bold">
              W
            </div>
            <div>
              <p className="text-lg font-bold text-[#17211B]">{tr("brand")}</p>

            </div>
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3 text-xs font-semibold text-[#17211B]"
          >
            <Languages className="h-4 w-4 text-[#16803C]" />
            {lang === "en" ? "हिंदी" : "English"}
          </button>
        </div>

        <section className="mt-8">
          <h1 className="text-2xl font-bold leading-tight text-[#17211B] sm:text-3xl">
            {tr("tagline")}
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">{tr("subtitle")}</p>

          {/* Primary Role Entry Buttons */}
          <div className="mt-6 space-y-3">
            <Link
              href="/login?role=worker"
              className="flex min-h-[76px] w-full items-center justify-between rounded-xl bg-[#16803C] px-5 py-4 text-white"
            >
              <div className="flex items-center gap-3.5">
                <HardHat className="h-7 w-7 shrink-0" />
                <div>
                  <p className="text-base font-bold">{tr("findWork")}</p>
                  <p className="text-sm text-[#EAF6EC]">{tr("findWorkSub")}</p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0" />
            </Link>

            <Link
              href="/login?role=employer"
              className="flex min-h-[76px] w-full items-center justify-between rounded-xl border-2 border-[#16803C] bg-[#EAF6EC] px-5 py-4 text-[#17211B]"
            >
              <div className="flex items-center gap-3.5">
                <Briefcase className="h-7 w-7 shrink-0 text-[#16803C]" />
                <div>
                  <p className="text-base font-bold">{tr("hireWorkers")}</p>
                  <p className="text-sm text-[#64748B]">{tr("hireWorkersSub")}</p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-[#16803C]" />
            </Link>
          </div>
        </section>

        {/* Six Approved Categories */}
        <section className="mt-8 rounded-xl border border-[#E5E7EB] p-4">
          <h2 className="text-base font-semibold">{lang === "hi" ? "काम के प्रकार" : "Types of work"}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {APPROVED_CATEGORIES.map((cat) => (
              <div
                key={cat.slug}
                className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white p-2.5 text-xs font-medium text-[#17211B]"
              >
                <CategoryIcon slug={cat.slug} className="h-4 w-4 shrink-0 text-[#16803C]" />
                <span className="min-w-0 break-words">{lang === "hi" ? cat.nameHi : cat.nameEn}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Clearly Labelled Demo Quick Sign-in */}
        {demo && <section className="mt-6 rounded-xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#16803C]">
              {lang === "hi" ? "डेमो खाता चुनें" : "Try a demo account"}
            </p>
            <MapPin className="h-4 w-4 text-[#16803C]" />
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            {lang === "hi" ? "कामगार या नियोक्ता के रूप में आज़माएँ।" : "Explore WorkNow as a worker or employer."}
          </p>

          {error && (
            <p role="alert" className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">{error}</p>
          )}

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void quickDemo("worker_ramesh", "/worker")}
              className="flex min-h-[48px] items-center justify-between rounded-xl border border-[#E5E7EB] px-3 py-2 text-left text-xs hover:bg-[#EAF6EC]"
            >
              <div>
                <p className="font-semibold text-[#17211B]">Ramesh Kumar (Worker)</p>
                <p className="text-[#64748B]">{tr("demoCarpenter")}</p>
              </div>
              <UserCheck className="h-4 w-4 text-[#16803C]" />
            </button>

            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void quickDemo("employer_sharma", "/employer")}
              className="flex min-h-[48px] items-center justify-between rounded-xl border border-[#E5E7EB] px-3 py-2 text-left text-xs hover:bg-[#EAF6EC]"
            >
              <div>
                <p className="font-semibold text-[#17211B]">Rajesh Sharma (Employer)</p>
                <p className="text-[#64748B]">{tr("demoPg")}</p>
              </div>
              <Briefcase className="h-4 w-4 text-[#16803C]" />
            </button>

            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void quickDemo("employer_anita", "/employer")}
              className="flex min-h-[48px] items-center justify-between rounded-xl border border-[#E5E7EB] px-3 py-2 text-left text-xs hover:bg-[#EAF6EC]"
            >
              <div>
                <p className="font-semibold text-[#17211B]">Anita Verma (Contractor)</p>
                <p className="text-[#64748B]">{tr("demoBulk")}</p>
              </div>
              <Briefcase className="h-4 w-4 text-[#16803C]" />
            </button>

            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void quickDemo("admin", "/admin")}
              className="flex min-h-[48px] items-center justify-between rounded-xl border border-[#E5E7EB] px-3 py-2 text-left text-xs hover:bg-[#EAF6EC]"
            >
              <div>
                <p className="font-semibold text-[#17211B]">{tr("adminAccess")}</p>
                <p className="text-[#64748B]">{tr("demoAdmin")}</p>
              </div>
              <ShieldCheck className="h-4 w-4 text-[#16803C]" />
            </button>
          </div>
        </section>}

        <footer className="mt-6 flex items-center justify-between text-xs text-[#64748B]">
          <span>{lang === "hi" ? "सीधा नकद या यूपीआई भुगतान" : "Direct Cash or UPI payments"}</span>
          <Link href="/login?role=admin" className="font-medium text-[#16803C] underline">
            {tr("adminAccess")}
          </Link>
        </footer>
      </div>
    </main>
  );
}
