"use client";

import { AlertTriangle, CheckCircle2, Clock, ShieldCheck } from "lucide-react";

export function VerificationBadge({ status }: { status: string }) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-[#EAF6EC] px-2 py-0.5 text-xs font-medium text-[#16803C]">
        <ShieldCheck className="h-3.5 w-3.5" />
        Verified
      </span>
    );
  }
  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">
        <Clock className="h-3.5 w-3.5" />
        Pending Check
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-[#64748B]">
      Unverified
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    open: "bg-[#EAF6EC] text-[#16803C]",
    partially_filled: "bg-blue-50 text-blue-700",
    filled: "bg-slate-100 text-slate-700",
    offer_received: "bg-blue-50 text-blue-700",
    accepted: "bg-amber-50 text-amber-800 border border-amber-200",
    confirmed: "bg-[#EAF6EC] text-[#16803C] border border-[#16803C]/20",
    in_progress: "bg-blue-50 text-blue-800 border border-blue-200",
    completed: "bg-[#EAF6EC] text-[#16803C]",
    payment_pending: "bg-amber-50 text-amber-800 border border-amber-200",
    paid: "bg-[#16803C] text-white",
    cancelled: "bg-slate-100 text-[#64748B]",
    disputed: "bg-red-50 text-red-700 border border-red-200",
    pending: "bg-amber-50 text-amber-800",
    resolved: "bg-[#EAF6EC] text-[#16803C]",
    under_review: "bg-blue-50 text-blue-700",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium capitalize ${
        styles[status] ?? "bg-slate-100 text-slate-700"
      }`}
    >
      {status === "paid" && <CheckCircle2 className="h-3.5 w-3.5" />}
      {status === "disputed" && <AlertTriangle className="h-3.5 w-3.5" />}
      {status.replace(/_/g, " ")}
    </span>
  );
}
