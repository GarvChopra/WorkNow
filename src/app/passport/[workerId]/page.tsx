"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { TopUtilityBar } from "@/components/shared/AppShell";
import { PassportCard } from "@/components/shared/PassportCard";
import { passportApi } from "@/services/api";
import type { WorkPassportView } from "@/types/domain";

export default function PublicWorkPassportPage() {
  const params = useParams<{ workerId: string }>();
  const router = useRouter();
  const [passport, setPassport] = useState<WorkPassportView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    passportApi
      .get(params.workerId)
      .then((res) => setPassport(res.passport))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load passport"));
  }, [params.workerId]);

  return (
    <div className="min-h-screen bg-white pb-12">
      <TopUtilityBar title="Work Passport" subtitle="Portable Verified Identity & History" />

      <main className="mx-auto max-w-xl space-y-4 px-4 py-5">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {passport ? (
          <PassportCard passport={passport} />
        ) : !error ? (
          <p className="py-10 text-center text-sm text-[#64748B]">Loading Work Passport...</p>
        ) : null}
      </main>
    </div>
  );
}
