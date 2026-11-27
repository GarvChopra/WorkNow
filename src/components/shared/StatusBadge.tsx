"use client";

import { useLanguage } from "@/hooks/useLanguage";
import { AlertTriangle, CheckCircle2, Clock, ShieldCheck } from "lucide-react";

export function VerificationBadge({ status }: { status: string }) {
  const { tr } = useLanguage();
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-[#EAF6EC] px-2 py-0.5 text-xs font-medium text-[#16803C]">
        <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
        {tr("verified")}
      </span>
    );
  }
  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">
        <Clock aria-hidden="true" className="h-3.5 w-3.5" />
        {tr("pending")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-[#64748B]">
      {tr("unverified")}
    </span>
  );
}

const hindiStatus: Record<string, string> = {
  open: "खुला", partially_filled: "कुछ जगहें भरीं", filled: "सभी जगहें भरीं",
  offer_received: "प्रस्ताव मिला", accepted: "स्वीकार किया", confirmed: "पुष्टि हुई",
  in_progress: "काम जारी", completed: "पूरा हुआ", payment_pending: "भुगतान बाकी",
  paid: "भुगतान हुआ", cancelled: "रद्द", disputed: "विवादित", pending: "बाकी",
  resolved: "हल हुआ", under_review: "जाँच में", dismissed: "खारिज",
};

export function StatusBadge({ status }: { status: string }) {
  const { lang } = useLanguage();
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
      {status === "paid" && <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />}
      {status === "disputed" && <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />}
      {(lang === "hi" && hindiStatus[status]) || status.replace(/_/g, " ")}
    </span>
  );
}
