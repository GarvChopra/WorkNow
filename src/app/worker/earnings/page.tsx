"use client";

import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { TopUtilityBar, WorkerBottomNav } from "@/components/shared/AppShell";
import { EarningsCard, MetricCard } from "@/components/worknow-ui/cards";
import { EmptyState, LoadingState } from "@/components/worknow-ui/primitives";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useLanguage } from "@/hooks/useLanguage";
import { workerApi } from "@/services/api";
import type { EarningsSummary, PaymentTransactionView } from "@/types/domain";

export default function WorkerEarningsPage() {
  const { lang, tr } = useLanguage();
  const money = new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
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
    <div className="min-h-screen bg-white pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <TopUtilityBar title={tr("navEarnings")} subtitle={lang === "hi" ? "नकद और यूपीआई से मिली कमाई" : "Confirmed Cash and UPI payments"} />

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5 sm:px-6">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#EAF6EC]/60 p-3 text-xs text-[#17211B]">
          {tr("directPaymentNote")}
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingState label={tr("loading")} />
        ) : summary ? (
          <>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="col-span-2 sm:col-span-1">
                <EarningsCard label={tr("todaysEarnings")} amount={money.format(summary.todayConfirmed)} />
              </div>
              <MetricCard label={lang === "hi" ? "इस हफ़्ते" : "This week"} value={money.format(summary.weekConfirmed)} />
              <MetricCard label={lang === "hi" ? "इस महीने" : "This month"} value={money.format(summary.monthConfirmed)} />
            </dl>
            {/* Strictly Separated Pending & Disputed Amounts */}
            <section className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl border border-[#E5E7EB] p-3">
                <p className="flex items-center gap-1 text-[#64748B]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#16803C]" /> {lang === "hi" ? "भुगतान हुए काम" : "Paid jobs"}
                </p>
                <p className="mt-1 text-base font-bold text-[#17211B]">
                  {summary.completedPaidJobsCount}
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="flex items-center gap-1 text-amber-800">
                  <Clock className="h-3.5 w-3.5" /> {tr("pending")}
                </p>
                <p className="mt-1 text-base font-bold text-amber-900">
                  {money.format(summary.pendingAmount)}
                </p>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                <p className="flex items-center gap-1 text-red-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> {lang === "hi" ? "विवादित" : "Disputed"}
                </p>
                <p className="mt-1 text-base font-bold text-red-800">
                  {money.format(summary.disputedAmount)}
                </p>
              </div>
            </section>

            {/* Transaction History */}
            <section className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#17211B]">
                {lang === "hi" ? "भुगतान का रिकॉर्ड" : "Payment history"} ({transactions.length})
              </h2>
              {transactions.length === 0 ? (
                <EmptyState title={lang === "hi" ? "अभी कोई भुगतान दर्ज नहीं है" : "No payments recorded yet"} />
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
        ) : null}
      </main>

      <WorkerBottomNav />
    </div>
  );
}
