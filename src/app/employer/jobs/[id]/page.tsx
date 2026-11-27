"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileBadge,
  IndianRupee,
  Phone,
  Star,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Suspense, useCallback, useEffect, useState } from "react";
import { TopUtilityBar } from "@/components/shared/AppShell";
import { StatusBadge, VerificationBadge } from "@/components/shared/StatusBadge";
import { bookingsApi, jobsApi } from "@/services/api";
import type { BookingDetailView, MaskedJobView } from "@/types/domain";

function EmployerJobManageContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const matchedCountParam = searchParams.get("matched");

  const [job, setJob] = useState<MaskedJobView | null>(null);
  const [bookings, setBookings] = useState<BookingDetailView[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    matchedCountParam
      ? `Work posted! Deterministic matcher notified ${matchedCountParam} eligible available worker(s).`
      : null
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await jobsApi.getById(params.id);
      setJob(res.job);
      setBookings(res.bookings ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load job bookings");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function runBookingAction(
    bookingId: string,
    payload: Parameters<typeof bookingsApi.update>[1],
    successText: string
  ) {
    setBusyId(bookingId);
    setError(null);
    setNotice(null);
    try {
      await bookingsApi.update(bookingId, payload);
      setNotice(successText);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancelJob() {
    if (!job) return;
    const reason = window.prompt("Provide a cancellation reason (recorded for workers):");
    if (!reason || reason.trim().length < 3) return;
    setError(null);
    try {
      await jobsApi.cancel(job.id, reason.trim());
      setNotice("Work requirement cancelled.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel job");
    }
  }

  return (
    <div className="min-h-screen bg-white pb-12">
      <TopUtilityBar title="Manage Bookings" subtitle={job?.title} />

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-5">
        <Link
          href="/employer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Find Workers
        </Link>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="rounded-xl border border-[#16803C]/30 bg-[#EAF6EC] p-3 text-xs font-medium text-[#16803C]">
            {notice}
          </div>
        )}

        {loading || !job ? (
          <p className="py-10 text-center text-sm text-[#64748B]">Loading...</p>
        ) : (
          <>
            <section className="rounded-xl border border-[#E5E7EB] bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-[#17211B]">{job.title}</h2>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {job.startDate} at {job.startTime} • {job.durationHours}h • ₹
                    {job.wagePerWorker}/worker • {job.locality}, {job.city}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#16803C]">
                    Slots filled: {job.confirmedWorkersCount} / {job.workersRequired} (
                    {job.spotsRemaining} remaining)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={job.status} />
                  {!["completed", "cancelled"].includes(job.status) && (
                    <button
                      type="button"
                      onClick={() => void handleCancelJob()}
                      className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700"
                    >
                      Cancel Requirement
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 text-sm text-[#17211B]">{job.description}</p>
            </section>

            {/* Workers List */}
            <section className="space-y-3">
              <h3 className="text-sm font-bold text-[#17211B]">
                Worker Responses & Bookings ({bookings.length})
              </h3>
              {bookings.length === 0 ? (
                <div className="rounded-xl border border-[#E5E7EB] p-6 text-center text-sm text-[#64748B]">
                  No workers have accepted this requirement yet. Eligible online workers in{" "}
                  {job.city} have been notified.
                </div>
              ) : (
                bookings.map((item) => (
                  <article
                    key={item.booking.id}
                    className="space-y-3 rounded-xl border border-[#E5E7EB] bg-white p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-bold text-[#17211B]">
                            {item.worker.fullName}
                          </h4>
                          <VerificationBadge status={item.worker.verificationStatus} />
                          <StatusBadge status={item.booking.status} />
                        </div>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          ID: {item.worker.workerCode} • {item.worker.yearsOfExperience} yrs exp
                          • {item.worker.currentLocality}, {item.worker.currentCity}
                        </p>
                        {item.worker.phone && (
                          <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-[#16803C]">
                            <Phone className="h-3.5 w-3.5" /> {item.worker.phone}
                          </p>
                        )}
                      </div>

                      <Link
                        href={`/passport/${item.worker.id}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3 text-xs font-semibold text-[#16803C]"
                      >
                        <FileBadge className="h-4 w-4" />
                        View Work Passport
                      </Link>
                    </div>

                    {/* Lifecycle Action Buttons */}
                    <div className="flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-3">
                      {item.booking.status === "accepted" && (
                        <button
                          type="button"
                          disabled={busyId === item.booking.id || job.spotsRemaining === 0}
                          onClick={() =>
                            void runBookingAction(
                              item.booking.id,
                              { action: "confirm" },
                              `${item.worker.fullName} confirmed! Private worksite address unlocked for worker.`
                            )
                          }
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#16803C] px-4 text-xs font-bold text-white disabled:opacity-50"
                        >
                          <UserCheck className="h-4 w-4" />
                          Confirm Worker
                        </button>
                      )}

                      {item.booking.status === "confirmed" && (
                        <button
                          type="button"
                          disabled={busyId === item.booking.id}
                          onClick={() =>
                            void runBookingAction(
                              item.booking.id,
                              { action: "mark_attendance", onTime: true },
                              "Attendance confirmed — work marked In Progress."
                            )
                          }
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#16803C] px-4 text-xs font-bold text-white"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Confirm Attendance & Start
                        </button>
                      )}

                      {["confirmed", "in_progress"].includes(item.booking.status) && (
                        <button
                          type="button"
                          disabled={busyId === item.booking.id}
                          onClick={() =>
                            void runBookingAction(
                              item.booking.id,
                              { action: "confirm_completion" },
                              "Work marked completed. Please confirm direct Cash/UPI payment."
                            )
                          }
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#16803C] bg-[#EAF6EC] px-4 text-xs font-bold text-[#16803C]"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Mark Completed
                        </button>
                      )}

                      {["completed", "payment_pending"].includes(item.booking.status) && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === item.booking.id}
                            onClick={() =>
                              void runBookingAction(
                                item.booking.id,
                                {
                                  action: "confirm_payment",
                                  method: "cash",
                                  referenceNote: "Paid directly in cash",
                                },
                                "Cash payment confirmed & recorded on Work Passport!"
                              )
                            }
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#16803C] px-4 text-xs font-bold text-white"
                          >
                            <IndianRupee className="h-4 w-4" />
                            Confirm Cash Paid (₹{item.booking.agreedWage})
                          </button>

                          <button
                            type="button"
                            disabled={busyId === item.booking.id}
                            onClick={() => {
                              const ref = window.prompt("Optional UPI reference / note:") || "";
                              void runBookingAction(
                                item.booking.id,
                                {
                                  action: "confirm_payment",
                                  method: "upi",
                                  referenceNote: ref || "Paid directly via UPI",
                                },
                                "UPI payment confirmed & recorded on Work Passport!"
                              );
                            }}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#16803C] bg-[#EAF6EC] px-4 text-xs font-bold text-[#16803C]"
                          >
                            <IndianRupee className="h-4 w-4" />
                            Confirm UPI Paid
                          </button>
                        </>
                      )}

                      {["completed", "payment_pending", "paid"].includes(
                        item.booking.status
                      ) &&
                        !item.review && (
                          <button
                            type="button"
                            disabled={busyId === item.booking.id}
                            onClick={() => {
                              const comment = window.prompt(
                                `Leave feedback for ${item.worker.fullName}:`
                              );
                              if (comment !== null) {
                                void runBookingAction(
                                  item.booking.id,
                                  {
                                    action: "submit_review",
                                    rating: 5,
                                    comment: comment.trim() || "Good reliable work.",
                                  },
                                  "Feedback added to worker's portable Work Passport."
                                );
                              }
                            }}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3.5 text-xs font-semibold text-[#17211B]"
                          >
                            <Star className="h-4 w-4 text-[#16803C]" />
                            Leave Feedback
                          </button>
                        )}

                      {["accepted", "confirmed"].includes(item.booking.status) && (
                        <button
                          type="button"
                          disabled={busyId === item.booking.id}
                          onClick={() => {
                            const reason = window.prompt("Cancellation reason:");
                            if (reason && reason.trim().length >= 3) {
                              void runBookingAction(
                                item.booking.id,
                                { action: "cancel", reason: reason.trim() },
                                "Booking cancelled."
                              );
                            }
                          }}
                          className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#E5E7EB] px-3 text-xs font-medium text-[#64748B]"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </button>
                      )}

                      {!["cancelled", "disputed"].includes(item.booking.status) && (
                        <button
                          type="button"
                          disabled={busyId === item.booking.id}
                          onClick={() => {
                            const description = window.prompt("Describe the issue to report:");
                            if (description && description.trim().length >= 5) {
                              void runBookingAction(
                                item.booking.id,
                                {
                                  action: "dispute",
                                  category: "other",
                                  description: description.trim(),
                                },
                                "Issue reported to WorkNow Admin."
                              );
                            }
                          }}
                          className="inline-flex h-10 items-center gap-1 rounded-xl border border-red-200 px-3 text-xs font-medium text-red-700"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" /> Report Issue
                        </button>
                      )}
                    </div>
                  </article>
                ))
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default function EmployerJobManagePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#64748B]">Loading...</div>}>
      <EmployerJobManageContent />
    </Suspense>
  );
}
