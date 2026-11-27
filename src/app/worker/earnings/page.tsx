"use client";

import { AlertTriangle, CheckCircle2, Clock, IndianRupee } from "lucide-react";
import { useEffect, useState } from "react";
import { TopUtilityBar, WorkerBottomNav } from "@/components/shared/AppShell";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useLanguage } from "@/hooks/useLanguage";
import { workerApi } from "@/services/api";
import type { EarningsSummary, PaymentTransactionView } from "@/types/domain";

export default function WorkerEarningsPage() {
  const { tr } = useLanguage();
  const [summary, setSummary] = useState<EarningsSummary | null>(null);
  const [transactions, setTransactions] = useState<PaymentTransactionView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    workerApi
      .getEarnings()
      .then((res) => {
        setSummary(res.summary);
        setTransactions(res.transactions);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load earnings"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-white pb-24">
      <TopUtilityBar title={tr("navEarnings")} subtitle="Confirmed Cash & UPI wage records" />

      <main className="mx-auto max-w-md space-y-4 px-4 py-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#EAF6EC]/60 p-3 text-xs text-[#17211B]">
          {tr("directPaymentNote")}
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {loading || !summary ? (
          <p className="py-10 text-center text-sm text-[#64748B]">{tr("loading")}</p>
        ) : (
          <>
            {/* Confirmed Earnings Grid */}
            <section className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-[#16803C]/30 bg-[#EAF6EC] p-3">
                <p className="text-[11px] text-[#64748B]">Today</p>
                <p className="mt-1 flex items-center text-lg font-bold text-[#16803C]">
                  <IndianRupee className="h-4 w-4" />
                  {summary.todayConfirmed}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-3">
                <p className="text-[11px] text-[#64748B]">This Week</p>
                <p className="mt-1 flex items-center text-lg font-bold text-[#17211B]">
                  <IndianRupee className="h-4 w-4" />
                  {summary.weekConfirmed}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-3">
                <p className="text-[11px] text-[#64748B]">This Month</p>
                <p className="mt-1 flex items-center text-lg font-bold text-[#17211B]">
                  <IndianRupee className="h-4 w-4" />
                  {summary.monthConfirmed}
                </p>
              </div>
            </section>

            {/* Strictly Separated Pending & Disputed Amounts */}
            <section className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl border border-[#E5E7EB] p-3">
                <p className="flex items-center gap-1 text-[#64748B]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#16803C]" /> Paid Jobs
                </p>
                <p className="mt-1 text-base font-bold text-[#17211B]">
                  {summary.completedPaidJobsCount}
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="flex items-center gap-1 text-amber-800">
                  <Clock className="h-3.5 w-3.5" /> Pending
                </p>
                <p className="mt-1 text-base font-bold text-amber-900">
                  ₹{summary.pendingAmount}
                </p>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                <p className="flex items-center gap-1 text-red-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> Disputed
                </p>
                <p className="mt-1 text-base font-bold text-red-800">
                  ₹{summary.disputedAmount}
                </p>
              </div>
            </section>

            {/* Transaction History */}
            <section className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#17211B]">
                Payment History ({transactions.length})
              </h2>
              {transactions.length === 0 ? (
                <div className="rounded-xl border border-[#E5E7EB] p-6 text-center text-xs text-[#64748B]">
                  No completed payment records yet.
                </div>
              ) : (
                transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="rounded-xl border border-[#E5E7EB] bg-white p-3.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-[#17211B]">{tx.jobTitle}</p>
                        <p className="mt-0.5 text-[#64748B]">
                          {tx.employerName} • {tx.city} • {tx.date}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-bold text-[#16803C]">₹{tx.agreedWage}</p>
                        <StatusBadge status={tx.status} />
                      </div>
                    </div>
                    <p className="mt-2 text-[11px] uppercase text-[#64748B]">
                      Method: {tx.method}
                      {tx.referenceNote ? ` • ${tx.referenceNote}` : ""}
                    </p>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </main>

      <WorkerBottomNav />
    </div>
  );
}
