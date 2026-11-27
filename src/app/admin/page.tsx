"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Link2,
  ShieldCheck,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { LoadingState } from "@/components/worknow-ui/primitives";
import { useActionDialog } from "@/components/worknow-ui/action-dialog";
import { useLanguage } from "@/hooks/useLanguage";
import { TopUtilityBar } from "@/components/shared/AppShell";
import { StatusBadge, VerificationBadge } from "@/components/shared/StatusBadge";
import { adminApi } from "@/services/api";
import type { SkillCategory } from "@/types/domain";

type DisputeOutcome = NonNullable<Parameters<typeof adminApi.updateDispute>[3]>;
type AdminOverview = Awaited<ReturnType<typeof adminApi.getOverview>>;

export default function AdminDashboardPage() {
  const { ask, dialog } = useActionDialog<DisputeOutcome>();
  const router = useRouter();
  const { lang, tr } = useLanguage();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<
    "analytics" | "workers" | "employers" | "jobs" | "disputes"
  >("analytics");
  const [manualJobId, setManualJobId] = useState("");
  const [manualWorkerId, setManualWorkerId] = useState("");
  const [autoConfirm, setAutoConfirm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getOverview();
      setData(res);
      const firstOpenJob = res.jobs.find((j) =>
        ["open", "partially_filled"].includes(j.status)
      );
      if (firstOpenJob && !manualJobId) setManualJobId(firstOpenJob.id);
      if (res.workers[0] && !manualWorkerId) setManualWorkerId(res.workers[0].id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Access denied";
      if (msg.includes("Authentication") || msg.includes("permissions")) {
        router.push("/login?role=admin");
        return;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [router, manualJobId, manualWorkerId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleVerify(
    targetType: "worker" | "employer" | "worker_skill",
    targetId: string,
    status: "verified" | "rejected" | "unverified",
    skillSlug?: SkillCategory
  ) {
    setNotice(null);
    setError(null);
    try {
      await adminApi.verify({ targetType, targetId, status, skillSlug });
      setNotice("Verification status updated.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification update failed");
    }
  }

  async function handleSuspend(userId: string, currentlySuspended: boolean) {
    const input = currentlySuspended ? undefined : await ask({ title: "Suspend account", min: 3, max: 240, submit: "Suspend account" });
    if (input === null) return;
    const reason = input?.text;
    try {
      await adminApi.setUserSuspension(userId, !currentlySuspended, reason);
      setNotice(currentlySuspended ? "Account reactivated." : "Account suspended.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update suspension");
    }
  }

  async function handleManualMatch(e: React.FormEvent) {
    e.preventDefault();
    if (!manualJobId || !manualWorkerId) return;
    setError(null);
    setNotice(null);
    try {
      const res = await adminApi.manualMatch({
        jobId: manualJobId,
        workerId: manualWorkerId,
        autoConfirm,
      });
      setNotice(
        res.mode === "confirmed"
          ? "Worker matched & confirmed atomically!"
          : "Manual work offer sent to worker."
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Manual match failed");
    }
  }

  async function handleResolveDispute(dispute: AdminOverview["disputes"][number]) {
    const hi = lang === "hi";
    const title = hi ? "विवाद सुलझाएँ" : "Resolve dispute";
    const result = await ask({
      title,
      description: dispute.description,
      drawer: true,
      min: 3,
      max: 500,
      submit: title,
      choice: dispute.bookingId ? {
        label: hi ? "बुकिंग का नतीजा" : "Booking outcome",
        options: [
          { value: "keep_status", label: hi ? "मौजूदा स्थिति रखें" : "Keep current status" },
          { value: "confirm_payment", label: hi ? "भुगतान की पुष्टि करें" : "Confirm payment" },
          { value: "cancel_booking", label: hi ? "बुकिंग रद्द करें" : "Cancel booking" },
        ],
      } : undefined,
    });
    if (!result) return;
    try {
      await adminApi.updateDispute(dispute.id, "resolved", result.text, result.choice);
      setNotice("Dispute marked resolved.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resolve dispute");
    }
  }

  return (
    <div className="min-h-screen bg-white pb-12">
      {dialog}
      <TopUtilityBar
        title={tr("adminOperations")}
        subtitle={tr("adminLiveSubtitle")}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-6">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "analytics", label: tr("adminAnalytics") },
            { id: "workers", label: `${tr("adminWorkers")} (${data?.workers.length ?? 0})` },
            { id: "employers", label: `${tr("adminEmployers")} (${data?.employers.length ?? 0})` },
            { id: "jobs", label: `${tr("adminJobs")} (${data?.jobs.length ?? 0})` },
            { id: "disputes", label: `${tr("adminDisputes")} (${data?.disputes.length ?? 0})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={tab === item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`min-h-11 rounded-xl border px-3.5 text-xs font-semibold ${
                tab === item.id
                  ? "border-[#16803C] bg-[#16803C] text-white"
                  : "border-[#E5E7EB] bg-white text-[#17211B]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="rounded-xl border border-[#16803C]/30 bg-[#EAF6EC] p-3 text-xs font-medium text-[#16803C]">
            {notice}
          </div>
        )}

        {loading ? (
          <LoadingState label="Loading admin overview…" />
        ) : data ? (
          <>
            {tab === "analytics" && (
              <div className="space-y-5">
                {/* Live Stored Analytics Grid */}
                <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    {
                      label: "Completed Paid Assignments",
                      value: data.analytics.completedPaidAssignments,
                      highlight: true,
                    },
                    {
                      label: "Confirmed Wages Paid",
                      value: `₹${data.analytics.totalConfirmedWagesPaid}`,
                      highlight: true,
                    },
                    { label: "Total Workers", value: data.analytics.totalWorkers },
                    { label: "Available Workers", value: data.analytics.availableWorkers },
                    { label: "Active Employers", value: data.analytics.activeEmployers },
                    { label: "Open Requirements", value: data.analytics.openWorkRequirements },
                    { label: "Confirmed Bookings", value: data.analytics.confirmedBookings },
                    {
                      label: "Pending Payments",
                      value: `${data.analytics.pendingPaymentsCount} (₹${data.analytics.pendingPaymentsAmount})`,
                    },
                    { label: "Repeat Employers", value: data.analytics.repeatEmployersCount },
                    { label: "Open Disputes", value: data.analytics.openDisputesCount },
                    {
                      label: "Avg Time to 1st Paid Job",
                      value:
                        data.analytics.avgHoursToFirstPaidAssignment !== null
                          ? `${data.analytics.avgHoursToFirstPaidAssignment}h`
                          : "—",
                    },
                    {
                      label: "Verified Workers / Employers",
                      value: `${data.analytics.verifiedWorkers} / ${data.analytics.verifiedEmployers}`,
                    },
                  ].map((metric) => (
                    <div
                      key={metric.label}
                      className={`rounded-xl border p-3.5 ${
                        metric.highlight
                          ? "border-[#16803C]/40 bg-[#EAF6EC]"
                          : "border-[#E5E7EB] bg-white"
                      }`}
                    >
                      <p className="text-[11px] text-[#64748B]">{metric.label}</p>
                      <p className="mt-1 text-xl font-bold text-[#17211B]">{metric.value}</p>
                    </div>
                  ))}
                </section>

                {/* Manual Concierge Matching Tool */}
                <section className="rounded-xl border border-[#E5E7EB] p-4">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-[#17211B]">
                    <Link2 className="h-4 w-4 text-[#16803C]" />
                    {tr("adminManual")}
                  </h2>
                  <form
                    onSubmit={handleManualMatch}
                    className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3"
                  >
                    <select
                      value={manualJobId}
                      onChange={(e) => setManualJobId(e.target.value)}
                      className="h-11 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs"
                    >
                      {data.jobs
                        .filter((j) => ["open", "partially_filled"].includes(j.status))
                        .map((j) => (
                          <option key={j.id} value={j.id}>
                            {j.title} ({j.city} • {j.spotsRemaining} open)
                          </option>
                        ))}
                    </select>

                    <select
                      value={manualWorkerId}
                      onChange={(e) => setManualWorkerId(e.target.value)}
                      className="h-11 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs"
                    >
                      {data.workers.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.fullName} — {w.primarySkill} ({w.currentCity})
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 text-xs text-[#17211B]">
                        <input
                          type="checkbox"
                          checked={autoConfirm}
                          onChange={(e) => setAutoConfirm(e.target.checked)}
                          className="accent-[#16803C]"
                        />
                        Auto-confirm
                      </label>
                      <button
                        type="submit"
                        className="h-11 flex-1 rounded-xl bg-[#16803C] px-4 text-xs font-bold text-white"
                      >
                        {tr("dispatchMatch")}
                      </button>
                    </div>
                  </form>
                </section>

                {/* Approved 6 Service Categories */}
                <section className="rounded-xl border border-[#E5E7EB] p-4">
                  <h2 className="text-sm font-bold text-[#17211B]">
                    {tr("lockedCategories")}
                  </h2>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {data.categories.map((c) => (
                      <span
                        key={c.slug}
                        className="rounded-xl border border-[#E5E7EB] bg-[#EAF6EC]/50 px-3 py-1.5 text-xs font-medium text-[#17211B]"
                      >
                        {c.nameEn} ({c.nameHi})
                      </span>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {tab === "workers" && (
              <section className="space-y-3">
                {data.workers.map((w) => (
                  <div
                    key={w.id}
                    className="space-y-2.5 rounded-xl border border-[#E5E7EB] p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#17211B]">{w.fullName}</span>
                          <span className="text-[#64748B]">{w.workerCode}</span>
                          <VerificationBadge status={w.verificationStatus} />
                          {w.isSuspended && (
                            <span className="rounded bg-red-100 px-2 py-0.5 font-semibold text-red-700">
                              SUSPENDED
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[#64748B]">
                          {w.phone} • {w.currentLocality}, {w.currentCity} •{" "}
                          {w.isAvailable ? "Online" : "Offline"} • Paid Jobs: {w.completedPaidCount}{" "}
                          (₹{w.totalConfirmedEarnings})
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/passport/${w.id}`}
                          className="rounded-xl border border-[#E5E7EB] px-3 py-1.5 font-semibold text-[#16803C]"
                        >
                          Passport
                        </Link>
                        {w.verificationStatus !== "verified" ? (
                          <button
                            type="button"
                            onClick={() => void handleVerify("worker", w.id, "verified")}
                            className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-[#16803C] px-3 py-1.5 font-bold text-white"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> Verify Worker
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleVerify("worker", w.id, "unverified")}
                            className="rounded-xl border border-[#E5E7EB] px-3 py-1.5 font-medium text-[#64748B]"
                          >
                            {tr("revokeVerify")}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleSuspend(w.userId, w.isSuspended)}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-1.5 font-medium text-red-700"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {w.isSuspended ? "Unsuspend" : "Suspend"}
                        </button>
                      </div>
                    </div>

                    {/* Individual Skill Verification Controls */}
                    <div className="flex flex-wrap items-center gap-2 border-t border-[#E5E7EB] pt-2.5">
                      <span className="font-medium text-[#64748B]">Skills:</span>
                      {w.skills.map((s) => (
                        <button
                          key={s.skillSlug}
                          type="button"
                          onClick={() =>
                            void handleVerify(
                              "worker_skill",
                              w.id,
                              s.verificationSource === "verified" ? "unverified" : "verified",
                              s.skillSlug
                            )
                          }
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                            s.verificationSource === "verified"
                              ? "border-[#16803C]/30 bg-[#EAF6EC] text-[#16803C]"
                              : "border-[#E5E7EB] text-[#64748B]"
                          }`}
                        >
                          {s.skillSlug} ({s.verificationSource}) — click to toggle
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            )}

            {tab === "employers" && (
              <section className="space-y-3">
                {data.employers.map((e) => (
                  <div
                    key={e.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] p-4 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#17211B]">
                          {e.businessName || e.fullName}
                        </span>
                        <VerificationBadge status={e.verificationStatus} />
                        {e.isSuspended && (
                          <span className="rounded bg-red-100 px-2 py-0.5 font-semibold text-red-700">
                            SUSPENDED
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[#64748B]">
                        {e.fullName} • {e.phone} • {e.employerType.replace(/_/g, " ")} •{" "}
                        {e.currentLocality}, {e.currentCity} • Jobs posted: {e.postedJobsCount}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {e.verificationStatus !== "verified" ? (
                        <button
                          type="button"
                          onClick={() => void handleVerify("employer", e.id, "verified")}
                          className="rounded-xl bg-[#16803C] px-3 py-1.5 font-bold text-white"
                        >
                          {tr("verifyEmployerLabel")}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleVerify("employer", e.id, "unverified")}
                          className="rounded-xl border border-[#E5E7EB] px-3 py-1.5 text-[#64748B]"
                        >
                          {tr("revokeVerify")}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleSuspend(e.userId, e.isSuspended)}
                        className="rounded-xl border border-red-200 px-3 py-1.5 font-medium text-red-700"
                      >
                        {e.isSuspended ? "Unsuspend" : "Suspend"}
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {tab === "jobs" && (
              <section className="space-y-3">
                {data.jobs.map((j) => (
                  <div
                    key={j.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] p-4 text-xs"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#17211B]">{j.title}</p>
                      <p className="text-[#64748B]">
                        {j.skillSlug} • {j.locality}, {j.city} • {j.startDate} {j.startTime} • ₹
                        {j.wagePerWorker}/worker • Confirmed {j.confirmedWorkersCount}/
                        {j.workersRequired}
                      </p>
                    </div>
                    <StatusBadge status={j.status} />
                  </div>
                ))}
              </section>
            )}

            {tab === "disputes" && (
              <section className="space-y-3">
                {data.disputes.length === 0 ? (
                  <div className="rounded-xl border border-[#E5E7EB] p-6 text-center text-sm text-[#64748B]">
                    {tr("noDisputes")}
                  </div>
                ) : (
                  data.disputes.map((d) => (
                    <div
                      key={d.id}
                      className="space-y-2 rounded-xl border border-[#E5E7EB] p-4 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="flex items-center gap-1.5 text-sm font-bold text-[#17211B]">
                            <AlertTriangle className="h-4 w-4 text-red-600" />
                            {d.category.toUpperCase()} — Raised by {d.raisedByName} (
                            {d.raisedByRole})
                          </p>
                          <p className="mt-1 text-[#17211B]">{d.description}</p>
                          {d.resolutionNotes && (
                            <p className="mt-1 rounded-lg bg-[#EAF6EC] p-2 text-[#16803C]">
                              Resolution: {d.resolutionNotes}
                            </p>
                          )}
                        </div>
                        <StatusBadge status={d.status} />
                      </div>
                      {d.status !== "resolved" && (
                        <button
                          type="button"
                          onClick={() => void handleResolveDispute(d)}
                          className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-[#16803C] px-3 py-1.5 font-bold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Resolve Dispute
                        </button>
                      )}
                    </div>
                  ))
                )}
              </section>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
