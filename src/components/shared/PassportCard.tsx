"use client";

import {
  Award,
  Briefcase,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Star,
  Wrench,
} from "lucide-react";
import { getCategoryLabel } from "@/config/categories";
import { useLanguage } from "@/hooks/useLanguage";
import type { WorkPassportView } from "@/types/domain";
import { VerificationBadge } from "@/components/shared/StatusBadge";

/**
 * Reusable portable Work Passport presentation component.
 * Distinguishes independently verified skills from self-reported skills
 * and preserves cross-city work history without exposing sensitive ID docs.
 */
export function PassportCard({ passport }: { passport: WorkPassportView }) {
  const { lang, tr } = useLanguage();

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#16803C]/30 bg-[#EAF6EC] p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#16803C]">
              {tr("workPassport")} • {passport.workerCode}
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#17211B]">{passport.fullName}</h2>
            <p className="mt-1 flex items-center gap-1 text-sm text-[#17211B]">
              <MapPin className="h-4 w-4 text-[#16803C]" />
              {passport.currentLocality}, {passport.currentCity}
              {passport.homeCity && passport.homeCity !== passport.currentCity && (
                <span className="text-xs text-[#64748B]">
                  (Moved from {passport.homeCity})
                </span>
              )}
            </p>
          </div>
          <VerificationBadge status={passport.verificationStatus} />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-white p-2.5 text-center border border-[#E5E7EB]">
            <p className="text-lg font-bold text-[#17211B]">{passport.completedAssignments}</p>
            <p className="text-[11px] text-[#64748B]">Completed</p>
          </div>
          <div className="rounded-xl bg-white p-2.5 text-center border border-[#E5E7EB]">
            <p className="text-lg font-bold text-[#17211B]">{passport.totalWorkingDays}</p>
            <p className="text-[11px] text-[#64748B]">Working Days</p>
          </div>
          <div className="rounded-xl bg-white p-2.5 text-center border border-[#E5E7EB]">
            <p className="text-lg font-bold text-[#17211B]">{passport.yearsOfExperience}y</p>
            <p className="text-[11px] text-[#64748B]">Experience</p>
          </div>
        </div>
      </div>

      {/* Skills: Verified vs Self-Reported clearly separated */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-[#17211B]">
          <Award className="h-4 w-4 text-[#16803C]" />
          Skills (Verified vs Self-Reported)
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {passport.skills.map((s) => (
            <div
              key={s.skillSlug}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                s.verificationSource === "verified"
                  ? "border-[#16803C]/30 bg-[#EAF6EC] text-[#16803C]"
                  : "border-[#E5E7EB] bg-white text-[#17211B]"
              }`}
            >
              {s.verificationSource === "verified" && <ShieldCheck className="h-3.5 w-3.5" />}
              <span>
                {getCategoryLabel(s.skillSlug, lang)}
                {s.isPrimary ? " (Primary)" : ""}
              </span>
              <span className="text-[10px] opacity-80">
                • {s.verificationSource === "verified" ? tr("verifiedSkill") : tr("selfReported")}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-[#64748B]">
          <Wrench className="h-4 w-4 text-[#16803C]" />
          {passport.hasOwnTools
            ? `Own tools: ${passport.toolsList.length > 0 ? passport.toolsList.join(", ") : "Yes"}`
            : "Does not carry personal tools"}
        </div>
      </div>

      {/* Reliability Indicators from Recorded Activity */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <h3 className="text-sm font-semibold text-[#17211B]">
          Recorded Reliability Indicators
        </h3>
        <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div className="rounded-xl border border-[#E5E7EB] p-2.5">
            <p className="text-[#64748B]">Completion Rate</p>
            <p className="mt-0.5 text-base font-bold text-[#17211B]">
              {passport.reliability.completionRatePercent !== null
                ? `${passport.reliability.completionRatePercent}%`
                : "No data yet"}
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] p-2.5">
            <p className="text-[#64748B]">On-Time Rate</p>
            <p className="mt-0.5 text-base font-bold text-[#17211B]">
              {passport.reliability.onTimeRatePercent !== null
                ? `${passport.reliability.onTimeRatePercent}%`
                : "No data yet"}
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] p-2.5">
            <p className="text-[#64748B]">Cities Worked</p>
            <p className="mt-0.5 text-base font-bold text-[#17211B]">
              {passport.citiesWorked.length > 0 ? passport.citiesWorked.join(", ") : passport.currentCity}
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] p-2.5">
            <p className="text-[#64748B]">Employer Feedback</p>
            <p className="mt-0.5 flex items-center gap-1 text-base font-bold text-[#17211B]">
              <Star className="h-4 w-4 text-[#16803C]" />
              {passport.reliability.averageRating !== null
                ? `${passport.reliability.averageRating} (${passport.reliability.reviewCount})`
                : "New"}
            </p>
          </div>
        </div>
      </div>

      {/* Cross-City Portable Work History */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-[#17211B]">
          <Briefcase className="h-4 w-4 text-[#16803C]" />
          {lang === "hi" ? "पिछले काम" : "Work history"} ({passport.workHistory.length})
        </h3>
        {passport.workHistory.length === 0 ? (
          <p className="mt-2 text-xs text-[#64748B]">
            No completed assignments recorded yet. Completed jobs stay on this Work Passport across cities.
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {passport.workHistory.map((item) => (
              <div
                key={item.bookingId}
                className="rounded-xl border border-[#E5E7EB] p-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#17211B]">{item.jobTitle}</p>
                    <p className="mt-0.5 text-[#64748B]">
                      {getCategoryLabel(item.skillSlug, lang)} • {item.locality}, {item.city} • {item.date}
                    </p>
                    <p className="mt-0.5 text-[#64748B]">
                      Employer: {item.employerDisplayName}{" "}
                      {item.employerVerified && (
                        <CheckCircle2 className="inline h-3.5 w-3.5 text-[#16803C]" />
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#16803C]">₹{item.agreedWage}</p>
                    <p className="text-[11px] capitalize text-[#64748B]">{item.paymentStatus}</p>
                  </div>
                </div>
                {item.feedback && (
                  <p className="mt-2 rounded-lg bg-[#EAF6EC]/60 p-2 text-[#17211B]">
                    “{item.feedback}” {item.rating ? `(${item.rating}/5)` : ""}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-[11px] text-[#64748B]">
        Privacy protection: Sensitive identity documents are never shown publicly on Work Passport.
      </p>
    </div>
  );
}
