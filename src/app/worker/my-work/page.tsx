"use client";

import { AlertTriangle, CheckCircle2, MapPin, Phone, Play, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import { EmptyState, LoadingState } from "@/components/worknow-ui/primitives";
import { useActionDialog } from "@/components/worknow-ui/action-dialog";
import { TopUtilityBar, WorkerBottomNav } from "@/components/shared/AppShell";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { bookingsApi } from "@/services/api";
import type { BookingDetailView } from "@/types/domain";

export default function WorkerMyWorkPage() {
  const { lang, tr } = useLanguage();
  const { ask, dialog } = useActionDialog();
  const [bookings, setBookings] = useState<BookingDetailView[]>([]);
  const [tab, setTab] = useState<"upcoming" | "active" | "completed">("upcoming");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bookingsApi.list();
      setBookings(res.bookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load bookings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function runAction(
    bookingId: string,
    payload: Parameters<typeof bookingsApi.update>[1]
  ) {
    setBusyId(bookingId);
    setError(null);
    try {
      await bookingsApi.update(bookingId, payload);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  const upcoming = bookings.filter((b) =>
    ["accepted", "confirmed"].includes(b.booking.status)
  );
  const active = bookings.filter((b) =>
    ["in_progress", "completed", "payment_pending", "disputed"].includes(b.booking.status)
  );
  const completed = bookings.filter((b) =>
    ["paid", "cancelled"].includes(b.booking.status)
  );

  const visible = tab === "upcoming" ? upcoming : tab === "active" ? active : completed;

  return (
    <div className="min-h-screen bg-white pb-[calc(6rem+env(safe-area-inset-bottom))]">
      {dialog}
      <TopUtilityBar title={tr("navMyWork")} />

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5 sm:px-6">
        <div className="grid grid-cols-3 gap-2">
          {[
            { key: "upcoming", label: `${lang === "hi" ? "आने वाले" : "Upcoming"} (${upcoming.length})` },
            { key: "active", label: `${lang === "hi" ? "चल रहे" : "Active"} (${active.length})` },
            { key: "completed", label: `${lang === "hi" ? "पूरे हुए" : "Completed"} (${completed.length})` },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={tab === item.key}
              onClick={() => setTab(item.key as typeof tab)}
              className={`h-11 rounded-xl border text-xs font-semibold ${
                tab === item.key
                  ? "border-[#16803C] bg-[#EAF6EC] text-[#16803C]"
                  : "border-[#E5E7EB] text-[#64748B]"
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

        {loading ? (
          <LoadingState label={tr("loading")} />
        ) : visible.length === 0 ? (
          <EmptyState title={lang === "hi" ? "यहाँ अभी कोई काम नहीं है" : "No assignments in this section"} />
        ) : (
          visible.map((item) => (
            <article
              key={item.booking.id}
              className="space-y-3 rounded-xl border border-[#E5E7EB] bg-white p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="break-words text-base font-bold text-[#17211B]">{item.job.title}</h2>
                  <p className="text-xs text-[#64748B]">
                    {item.employer.businessName || item.employer.fullName} • {item.job.startDate}{" "}
                    {item.job.startTime}
                  </p>
                </div>
                <StatusBadge status={item.booking.status} />
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1 text-[#64748B]">
                  <MapPin className="h-3.5 w-3.5 text-[#16803C]" />
                  {item.job.locality}, {item.job.city}
                </span>
                <span className="text-base font-bold text-[#16803C]">
                  ₹{item.booking.agreedWage}
                </span>
              </div>

              {item.job.privateWorksiteAddress && (
                <div className="rounded-xl bg-[#EAF6EC] p-2.5 text-xs text-[#17211B]">
                  <p className="font-semibold">Worksite Address:</p>
                  <p>{item.job.privateWorksiteAddress}</p>
                  {item.employer.phone && (
                    <p className="mt-1 flex items-center gap-1 font-medium text-[#16803C]">
                      <Phone className="h-3.5 w-3.5" /> {item.employer.phone}
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {item.booking.status === "confirmed" && (
                  <button
                    type="button"
                    disabled={busyId === item.booking.id}
                    onClick={() => void runAction(item.booking.id, { action: "start_work" })}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#16803C] px-3.5 text-xs font-bold text-white"
                  >
                    <Play className="h-3.5 w-3.5" /> {tr("startWorkLabel")}
                  </button>
                )}

                {["confirmed", "in_progress"].includes(item.booking.status) && (
                  <button
                    type="button"
                    disabled={busyId === item.booking.id}
                    onClick={() =>
                      void runAction(item.booking.id, { action: "confirm_completion" })
                    }
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#16803C] bg-[#EAF6EC] px-3.5 text-xs font-bold text-[#16803C]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> {tr("markWorkCompleted")}
                  </button>
                )}

                {["completed", "payment_pending"].includes(item.booking.status) && (
                  <button
                    type="button"
                    disabled={busyId === item.booking.id}
                    onClick={() =>
                      void runAction(item.booking.id, {
                        action: "confirm_payment_received",
                        referenceNote: "Received directly by worker",
                      })
                    }
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#16803C] px-3.5 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> {tr("confirmPaymentReceived")}
                  </button>
                )}

                {["accepted", "confirmed"].includes(item.booking.status) && (
                  <button
                    type="button"
                    disabled={busyId === item.booking.id}
                    onClick={async () => {
                      const reason = (await ask({ title: lang === "hi" ? "बुकिंग रद्द करें" : "Cancel booking", min: 3, max: 240, submit: lang === "hi" ? "बुकिंग रद्द करें" : "Cancel booking" }))?.text;
                      if (reason && reason.trim().length >= 3) {
                        void runAction(item.booking.id, {
                          action: "cancel",
                          reason: reason.trim(),
                        });
                      }
                    }}
                    className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-[#E5E7EB] px-3 text-xs font-medium text-[#64748B]"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}

                {["confirmed", "in_progress", "completed", "payment_pending", "paid"].includes(
                  item.booking.status
                ) && (
                  <button
                    type="button"
                    disabled={busyId === item.booking.id}
                    onClick={async () => {
                      const description = (await ask({ title: lang === "hi" ? "समस्या बताएँ" : "Report an issue", min: 5, max: 500, submit: lang === "hi" ? "रिपोर्ट भेजें" : "Send report" }))?.text;
                      if (description && description.trim().length >= 5) {
                        void runAction(item.booking.id, {
                          action: "dispute",
                          category: "payment",
                          description: description.trim(),
                        });
                      }
                    }}
                    className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-red-200 px-3 text-xs font-medium text-red-700"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" /> {tr("reportIssue")}
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </main>

      <WorkerBottomNav />
    </div>
  );
}
