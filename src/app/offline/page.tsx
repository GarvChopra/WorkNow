"use client";

import Link from "next/link";
import { RefreshCw, WifiOff } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

export default function OfflinePage() {
  const { lang } = useLanguage();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white px-5 py-10 text-center">
      <div className="w-full max-w-sm rounded-xl border border-[#E5E7EB] bg-white p-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#EAF6EC] text-[#16803C]">
          <WifiOff className="h-7 w-7" aria-hidden="true" />
        </div>

        <h1 className="mt-4 text-xl font-bold text-[#17211B]">
          {lang === "hi" ? "इंटरनेट कनेक्शन नहीं है" : "You are offline"}
        </h1>
        <p className="mt-2 text-sm text-[#64748B]">
          {lang === "hi"
            ? "नए काम, उपलब्धता और बुकिंग देखने के लिए इंटरनेट कनेक्शन ज़रूरी है। कृपया नेटवर्क जांचें और फिर कोशिश करें।"
            : "Live nearby jobs, availability status, and bookings require an internet connection. Please check your connection and try again."}
        </p>

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#16803C] px-4 text-sm font-bold text-white"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {lang === "hi" ? "फिर कोशिश करें" : "Try Again"}
          </button>

          <Link
            href="/"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-[#E5E7EB] px-4 text-sm font-semibold text-[#17211B]"
          >
            {lang === "hi" ? "होम पर जाएं" : "Back to Home"}
          </Link>
        </div>
      </div>
    </main>
  );
}
