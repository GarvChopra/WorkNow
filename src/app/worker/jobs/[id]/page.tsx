"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  IndianRupee,
  Lock,
  MapPin,
  ShieldAlert,
  Users,
  Wrench,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { getCategoryLabel } from "@/config/categories";
import { Button, LoadingState } from "@/components/worknow-ui/primitives";
import { TopUtilityBar, WorkerBottomNav } from "@/components/shared/AppShell";
import { StatusBadge, VerificationBadge } from "@/components/shared/StatusBadge";
import { useLanguage } from "@/hooks/useLanguage";
import { bookingsApi, jobsApi } from "@/services/api";
import type { BookingDetailView, MaskedJobView, MatchedJobView } from "@/types/domain";

export default function WorkerJobDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { lang, tr } = useLanguage();

  const [job, setJob] = useState<MaskedJobView | null>(null);
  const [myBooking, setMyBooking] = useState<BookingDetailView | null>(null);
  const [matchInfo, setMatchInfo] = useState<MatchedJobView["match"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await jobsApi.getById(params.id);
      setJob(res.job);
      setMyBooking(res.myBooking ?? null);
      setMatchInfo(res.matchInfo ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load job");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleRespond(action: "accept" | "decline") {
    if (!job) return;
    setActing(true);
    setError(null);
    setMessage(null);
    try {
      await bookingsApi.respond(job.id, action);
      if (action === "decline") {
        router.push("/worker");
        return;
      }
      setMessage("Work accepted! Waiting for employer confirmation.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setActing(false);
    }
  }

  return (
    <div className="min-h-screen bg-white pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <TopUtilityBar title={lang === "hi" ? "काम की जानकारी" : "Job details"} subtitle={job?.title} />

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5 sm:px-6">
        <Link
          href="/worker"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[#64748B]"
        >
          <ArrowLeft className="h-4 w-4" />
          {tr("nearbyWork")}
        </Link>

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-xl border border-[#16803C]/30 bg-[#EAF6EC] p-3 text-xs font-medium text-[#16803C]">
            {message}
          </div>
        )}

        {loading ? (
          <LoadingState label={tr("loading")} />
        ) : job ? (
          <>
            {/* Highly Visible Wage & Working Hours Hero */}
            <section className="rounded-xl border border-[#16803C]/30 bg-[#EAF6EC] p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase text-[#16803C]">
                    {getCategoryLabel(job.skillSlug, lang)}
                  </span>
                  <h2 className="mt-0.5 text-xl font-bold text-[#17211B]">{job.title}</h2>
                </div>
                {myBooking && <StatusBadge status={myBooking.booking.status} />}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#E5E7EB] bg-white p-3">
                  <p className="text-xs text-[#64748B]">{lang === "hi" ? "मज़दूरी" : "Offered wage"}</p>
                  <p className="mt-0.5 flex items-center text-2xl font-bold text-[#16803C]">
                    <IndianRupee className="h-5 w-5" />
                    {job.wagePerWorker}
                  </p>
                  <p className="text-[11px] uppercase text-[#64748B]">
                    {job.paymentMethod.replace(/_/g, " ")} • {job.paymentTimeline.replace(/_/g, " ")}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-white p-3">
                  <p className="text-xs text-[#64748B]">{lang === "hi" ? "काम के घंटे" : "Working hours"}</p>
                  <p className="mt-0.5 text-lg font-bold text-[#17211B]">
                    {job.durationHours} {lang === "hi" ? "घंटे" : "hours"}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {job.startDate} • {job.startTime}
                  </p>
                </div>
              </div>
            </section>

            {/* Full Details */}
            <section className="space-y-3 rounded-xl border border-[#E5E7EB] bg-white p-4 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase text-[#64748B]">{lang === "hi" ? "काम का विवरण" : "Description"}</p>
                <p className="mt-1 text-[#17211B]">{job.description}</p>
              </div>

              <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-3">
                <div>
                  <p className="text-xs text-[#64748B]">{tr("employerRole")}</p>
                  <p className="font-semibold text-[#17211B]">
                    {job.employerBusinessName || job.employerName}
                  </p>
                </div>
                <VerificationBadge status={job.employerVerificationStatus} />
              </div>

              <div className="space-y-2 border-t border-[#E5E7EB] pt-3 text-xs text-[#17211B]">
                <p className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-[#16803C]" />
                  <span>
                    <strong>{lang === "hi" ? "आसपास का इलाका" : "Approximate area"}</strong> {job.approximateArea} ({job.locality},{" "}
                    {job.city})
                    {matchInfo ? ` • ${matchInfo.distanceKm} km away` : ""}
                  </span>
                </p>

                {job.privateWorksiteAddress ? (
                  <p className="rounded-xl bg-[#EAF6EC] p-2.5 text-[#17211B]">
                    <strong>{lang === "hi" ? "काम का पता" : "Worksite address"}</strong> {job.privateWorksiteAddress}
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 rounded-xl bg-slate-50 p-2.5 text-[#64748B]">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    {lang === "hi" ? "बुकिंग की पुष्टि के बाद काम का पूरा पता दिखेगा।" : "The full address appears once the employer confirms your booking."}
                  </p>
                )}

                <p className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#16803C]" />
                  Start: {job.startDate} at {job.startTime}
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#16803C]" />
                  Duration: {job.durationHours} {lang === "hi" ? "घंटे" : "hours"}
                </p>
                <p className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#16803C]" />
                  {tr("workersNeeded")} {job.workersRequired} ({job.spotsRemaining} spots remaining)
                </p>
                <p className="flex items-start gap-2">
                  <Wrench className="h-4 w-4 shrink-0 text-[#16803C]" />
                  <span>
                    Tools:{" "}
                    {job.toolsRequired
                      ? job.toolsDescription || "Worker must bring own tools"
                      : "Provided on site / No personal tools required"}
                  </span>
                </p>
                {job.safetyRequirements && (
                  <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-amber-900">
                    <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      <strong>Safety:</strong> {job.safetyRequirements}
                    </span>
                  </p>
                )}
              </div>
            </section>

            {/* Clear Accept / Decline Actions (worker is never forced) */}
            {!myBooking || myBooking.booking.status === "cancelled" ? (
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" disabled={acting} onClick={() => void handleRespond("decline")}>
                  {tr("decline")}
                </Button>
                <Button disabled={acting || job.spotsRemaining === 0 || matchInfo?.timingConflict} onClick={() => void handleRespond("accept")}>
                  {acting ? tr("loading") : tr("acceptWork")}
                </Button>
              </div>
            ) : (
              <Link
                href="/worker/my-work"
                className="flex h-12 w-full items-center justify-center rounded-xl bg-[#16803C] text-sm font-bold text-white"
              >
                {tr("manageMyWork")}
              </Link>
            )}
          </>
        ) : null}
      </main>

      <WorkerBottomNav />
    </div>
  );
}
