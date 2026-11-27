"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, MapPin, Users, Wrench } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { APPROVED_CATEGORIES, getCategoryLabel } from "@/config/categories";
import { TopUtilityBar, WorkerBottomNav } from "@/components/shared/AppShell";
import { AvailabilityToggle } from "@/components/worknow-ui/availability";
import { JobCard } from "@/components/worknow-ui/cards";
import { EmptyState, LoadingState } from "@/components/worknow-ui/primitives";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { StatusBadge, VerificationBadge } from "@/components/shared/StatusBadge";
import { useLanguage } from "@/hooks/useLanguage";
import { workerApi, type WorkerDashboardResponse } from "@/services/api";

export default function WorkerHomePage() {
  const { lang, tr } = useLanguage();
  const router = useRouter();
  const money = new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
  const [data, setData] = useState<WorkerDashboardResponse | null>(null);
  const [skillFilter, setSkillFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await workerApi.getDashboard({ skill: skillFilter || undefined });
      setData(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load dashboard";
      if (msg.includes("Authentication")) {
        router.push("/login?role=worker");
        return;
      }
      if (msg.includes("onboarding")) {
        router.push("/onboarding/worker");
        return;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [router, skillFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleToggleAvailability() {
    if (!data) return;
    setToggling(true);
    try {
      await workerApi.setAvailability(!data.availability.isAvailable);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not toggle availability");
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="min-h-screen bg-white pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <TopUtilityBar
        title={data ? `${lang === "hi" ? "नमस्ते" : "Hello"}, ${data.user.fullName}` : tr("brand")}
        subtitle={
          data
            ? `${data.workerProfile.currentLocality}, ${data.workerProfile.currentCity} • ${data.workerProfile.workerCode}`
            : undefined
        }
      />

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5 sm:px-6">
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {loading && !data ? (
          <LoadingState label={tr("loading")} />
        ) : data ? (
          <>
            {/* Location Bar with New City Mode quick link */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-xl border border-[#E5E7EB] px-3.5 py-1 text-sm">
              <div className="flex flex-wrap items-center gap-2 text-[#17211B]">
                <MapPin className="h-4 w-4 text-[#16803C]" />
                <span className="font-medium">
                  {data.workerProfile.currentLocality}, {data.workerProfile.currentCity}
                </span>
                {data.localSummary.isDemoLocation && (
                  <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                    {lang === "hi" ? "डेमो शहर" : "Demo city"}
                  </span>
                )}
              </div>
              <Link
                href="/worker/profile#new-city-mode"
                className="inline-flex min-h-11 shrink-0 items-center font-semibold text-[#126930]"
              >
                {tr("changeLocation")}
              </Link>
            </div>

            <AvailabilityToggle
              label={tr("availableForWork")}
              available={data.availability.isAvailable}
              availableLabel={tr("availableSub")}
              unavailableLabel={tr("offlineSub")}
              disabled={toggling}
              onChange={() => void handleToggleAvailability()}
            />
            {/* Two Compact Statistics Cards */}
            <section className="grid grid-cols-2 gap-3">
              <Link
                href="/worker/earnings"
                className="rounded-xl border border-[#E5E7EB] bg-white p-3.5"
              >
                <p className="text-xs text-[#64748B]">{tr("todaysEarnings")}</p>
                <p className="mt-1 flex items-center text-2xl font-bold text-[#16803C]">
                  {money.format(data.stats.todaysEarnings)}
                </p>
              </Link>

              <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5">
                <p className="text-xs text-[#64748B]">{tr("availableJobs")}</p>
                <p className="mt-1 text-2xl font-bold text-[#17211B]">
                  {data.stats.availableJobsCount}
                </p>
              </div>
            </section>

            {/* Skill Filter Pills */}
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                aria-pressed={skillFilter === ""}
                onClick={() => setSkillFilter("")}
                className={`min-h-11 shrink-0 rounded-xl border px-3 py-2 text-sm font-semibold ${
                  skillFilter === ""
                    ? "border-[#16803C] bg-[#16803C] text-white"
                    : "border-[#E5E7EB] bg-white text-[#17211B]"
                }`}
              >
                {lang === "hi" ? "सभी" : "All"} ({data.localSummary.openJobsCount})
              </button>
              {APPROVED_CATEGORIES.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  aria-pressed={skillFilter === cat.slug}
                  onClick={() => setSkillFilter(cat.slug)}
                  className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold ${
                    skillFilter === cat.slug
                      ? "border-[#16803C] bg-[#16803C] text-white"
                      : "border-[#E5E7EB] bg-white text-[#17211B]"
                  }`}
                >
                  <CategoryIcon slug={cat.slug} className="h-3.5 w-3.5" />
                  {lang === "hi" ? cat.nameHi : cat.nameEn}
                </button>
              ))}
            </div>

            {/* Nearby Work Opportunities */}
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-[#17211B]">
                {tr("nearbyWork")} — {data.workerProfile.currentCity}
              </h2>

              {loading ? <LoadingState label={tr("loading")} /> : data.matchedJobs.length === 0 ? (
                <EmptyState
                  title={lang === "hi" ? "इस फ़िल्टर में कोई काम नहीं मिला" : "No work matches this filter"}
                  description={lang === "hi" ? "फ़िल्टर हटाएँ या अपना स्थान बदलें।" : "Clear the filter or change your location."}
                />
              ) : (
                data.matchedJobs.map(({ job, match, booking }) => (
                  <JobCard
                    key={job.id}
                    title={job.title}
                    category={job.skillSlug}
                    profession={getCategoryLabel(job.skillSlug, lang)}
                    area={job.locality}
                    wage={money.format(job.wagePerWorker)}
                    distance={`${match.distanceKm} ${lang === "hi" ? "किमी" : "km"}`}
                    duration={`${job.durationHours} ${lang === "hi" ? "घंटे" : "hr"}`}
                    href={`/worker/jobs/${job.id}`}
                    actionLabel={tr("viewWork")}
                    actionAccessibleLabel={`${tr("viewWork")} · ${job.title}`}
                    details={
                      <div className="grid gap-2 border-t border-[#E5E7EB] pt-3">
                        <div className="flex flex-wrap gap-3 text-sm text-[#64748B]">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock aria-hidden="true" size={16} />{job.startDate} · {job.startTime}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users aria-hidden="true" size={16} />{job.spotsRemaining}/{job.workersRequired} {lang === "hi" ? "ज़रूरत" : "needed"}
                          </span>
                          {job.toolsRequired && <span className="inline-flex items-center gap-1.5">
                            <Wrench aria-hidden="true" size={16} />{lang === "hi" ? "औज़ार ज़रूरी" : "Tools required"}
                          </span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <VerificationBadge status={job.employerVerificationStatus} />
                          {booking && <StatusBadge status={booking.status} />}
                          {job.isDemo && <span className="text-sm text-[#64748B]">{lang === "hi" ? "डेमो काम" : "Demo listing"}</span>}
                          {match.timingConflict && <span className="text-sm font-medium text-red-700">{lang === "hi" ? "समय का टकराव" : "Time conflict"}</span>}
                        </div>
                      </div>
                    }
                  />
                ))
              )}
            </section>
          </>
        ) : null}
      </main>

      <WorkerBottomNav />
    </div>
  );
}
