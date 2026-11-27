"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  MapPin,
  PlusCircle,
  Users,
  CheckCircle2,
  FileBadge,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { APPROVED_CATEGORIES, getCategoryLabel } from "@/config/categories";
import { TopUtilityBar } from "@/components/shared/AppShell";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { StatusBadge, VerificationBadge } from "@/components/shared/StatusBadge";
import { useLanguage } from "@/hooks/useLanguage";
import { employerApi, type EmployerDashboardResponse } from "@/services/api";

export default function EmployerDashboardPage() {
  const { lang, tr } = useLanguage();
  const router = useRouter();
  const [data, setData] = useState<EmployerDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [discoveredWorkers, setDiscoveredWorkers] = useState<
    Awaited<ReturnType<typeof employerApi.discoverWorkers>>["workers"]
  >([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await employerApi.getDashboard();
      setData(res);
      const workersRes = await employerApi.discoverWorkers({
        city: res.employerProfile.currentCity,
        availableOnly: true,
      });
      setDiscoveredWorkers(workersRes.workers);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not load dashboard";
      if (msg.includes("Authentication")) {
        router.push("/login?role=employer");
        return;
      }
      if (msg.includes("onboarding")) {
        router.push("/onboarding/employer");
        return;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSelectSkill(slug: string) {
    const next = selectedSkill === slug ? null : slug;
    setSelectedSkill(next);
    if (!data) return;
    const workersRes = await employerApi.discoverWorkers({
      city: data.employerProfile.currentCity,
      skill: next || undefined,
      availableOnly: true,
    });
    setDiscoveredWorkers(workersRes.workers);
  }

  const confirmedBookings =
    data?.bookings.filter((b) => ["confirmed", "in_progress"].includes(b.booking.status)) ??
    [];
  const pendingConfirmBookings =
    data?.bookings.filter((b) => b.booking.status === "accepted") ?? [];

  return (
    <div className="min-h-screen bg-white pb-12">
      <TopUtilityBar
        title={tr("findWorkersHeader")}
        subtitle={
          data
            ? `${data.employerProfile.businessName || data.user.fullName} • ${data.employerProfile.currentLocality}, ${data.employerProfile.currentCity}`
            : undefined
        }
      />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-5">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {loading || !data ? (
          <p className="py-12 text-center text-sm text-[#64748B]">{tr("loading")}</p>
        ) : (
          <>
            {/* Top Action Bar */}
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#16803C]/30 bg-[#EAF6EC] p-4">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold text-[#17211B]">
                  <MapPin className="h-4 w-4 text-[#16803C]" />
                  {data.employerProfile.currentLocality}, {data.employerProfile.currentCity}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <VerificationBadge status={data.employerProfile.verificationStatus} />
                  <span className="text-xs text-[#64748B]">
                    {data.activeJobs.length} active requirements • {confirmedBookings.length}{" "}
                    confirmed workers
                  </span>
                </div>
              </div>

              <Link
                href="/employer/post-work"
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#16803C] px-5 text-sm font-bold text-white"
              >
                <PlusCircle className="h-5 w-5" />
                {tr("postWork")}
              </Link>
            </section>

            {/* 6-Profession Clean Icon Grid */}
            <section>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#17211B]">
                  6 Approved Professions (Online in {data.employerProfile.currentCity})
                </h2>
                {selectedSkill && (
                  <button
                    type="button"
                    onClick={() => void handleSelectSkill(selectedSkill)}
                    className="text-xs font-semibold text-[#16803C]"
                  >
                    Show all
                  </button>
                )}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {APPROVED_CATEGORIES.map((cat) => {
                  const countObj = data.availableWorkersBySkill.find(
                    (c) => c.skillSlug === cat.slug
                  );
                  const active = selectedSkill === cat.slug;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => void handleSelectSkill(cat.slug)}
                      className={`flex items-center justify-between rounded-xl border p-3 text-left ${
                        active
                          ? "border-[#16803C] bg-[#EAF6EC]"
                          : "border-[#E5E7EB] bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <CategoryIcon slug={cat.slug} className="h-5 w-5 text-[#16803C]" />
                        <div>
                          <p className="text-xs font-bold text-[#17211B]">
                            {lang === "hi" ? cat.nameHi : cat.nameEn}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {countObj?.availableCount ?? 0} online
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Action Needed: Workers Waiting for Confirmation */}
            {pendingConfirmBookings.length > 0 && (
              <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <h2 className="text-sm font-bold text-amber-900">
                  Workers Accepted — Ready for Your Confirmation ({pendingConfirmBookings.length})
                </h2>
                <div className="mt-2.5 space-y-2">
                  {pendingConfirmBookings.map((b) => (
                    <div
                      key={b.booking.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white p-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#17211B]">
                          {b.worker.fullName} ({b.worker.workerCode})
                        </p>
                        <p className="text-[#64748B]">
                          For: {b.job.title} • ₹{b.booking.agreedWage}
                        </p>
                      </div>
                      <Link
                        href={`/employer/jobs/${b.job.id}`}
                        className="rounded-xl bg-[#16803C] px-3.5 py-2 font-bold text-white"
                      >
                        Review & Confirm
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Active Requirements */}
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-[#17211B]">
                Active Work Requirements ({data.activeJobs.length})
              </h2>
              {data.activeJobs.length === 0 ? (
                <div className="rounded-xl border border-[#E5E7EB] p-6 text-center text-sm text-[#64748B]">
                  No active work requirements. Click “Post Work” to hire 1 or more workers.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {data.activeJobs.map((job) => (
                    <article
                      key={job.id}
                      className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[#EAF6EC] px-2 py-0.5 text-xs font-semibold text-[#16803C]">
                            <CategoryIcon slug={job.skillSlug} className="h-3.5 w-3.5" />
                            {getCategoryLabel(job.skillSlug, lang)}
                          </span>
                          <StatusBadge status={job.status} />
                        </div>
                        <h3 className="mt-2 text-base font-bold text-[#17211B]">{job.title}</h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-[#64748B]">
                          <Calendar className="h-3.5 w-3.5" />
                          {job.startDate} at {job.startTime} ({job.durationHours}h) • ₹
                          {job.wagePerWorker}/worker
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-[#17211B]">
                          <Users className="h-3.5 w-3.5 text-[#16803C]" />
                          Confirmed: {job.confirmedWorkersCount}/{job.workersRequired} • Pending
                          acceptance: {job.acceptedWorkersCount}
                        </p>
                      </div>

                      <div className="mt-3 border-t border-[#E5E7EB] pt-3">
                        <Link
                          href={`/employer/jobs/${job.id}`}
                          className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-[#16803C] bg-[#EAF6EC] text-xs font-bold text-[#16803C]"
                        >
                          Manage Workers & Bookings
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Available Local Workers Preview */}
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-[#17211B]">
                Currently Available Workers in {data.employerProfile.currentCity} (
                {discoveredWorkers.length})
              </h2>
              {discoveredWorkers.length === 0 ? (
                <p className="rounded-xl border border-[#E5E7EB] p-4 text-xs text-[#64748B]">
                  No online workers match this filter right now. Post a work requirement to
                  notify matching workers when they come online.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {discoveredWorkers.map((w) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-3.5 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-[#17211B]">{w.fullName}</p>
                          <VerificationBadge status={w.verificationStatus} />
                        </div>
                        <p className="mt-0.5 text-[#64748B]">
                          {getCategoryLabel(w.primarySkill, lang)} • {w.yearsOfExperience}y exp •{" "}
                          {w.currentLocality}
                        </p>
                        <p className="mt-0.5 text-[#64748B]">
                          Expected: ₹{w.expectedDailyWage}/day •{" "}
                          {w.hasOwnTools ? "Own tools" : "No own tools"} • {w.completedAssignments}{" "}
                          completed
                        </p>
                      </div>

                      <Link
                        href={`/passport/${w.id}`}
                        className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#E5E7EB] px-2.5 font-semibold text-[#16803C]"
                      >
                        <FileBadge className="h-3.5 w-3.5" />
                        Passport
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Previous Bookings */}
            {data.pastJobs.length > 0 && (
              <section className="space-y-2.5">
                <h2 className="text-sm font-bold text-[#17211B]">
                  Previous Requirements ({data.pastJobs.length})
                </h2>
                {data.pastJobs.map((job) => (
                  <Link
                    key={job.id}
                    href={`/employer/jobs/${job.id}`}
                    className="flex items-center justify-between rounded-xl border border-[#E5E7EB] p-3 text-xs hover:bg-slate-50"
                  >
                    <div>
                      <p className="font-bold text-[#17211B]">{job.title}</p>
                      <p className="text-[#64748B]">
                        {job.startDate} • {job.locality}, {job.city} • ₹{job.wagePerWorker}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#16803C]" />
                      <StatusBadge status={job.status} />
                    </div>
                  </Link>
                ))}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
