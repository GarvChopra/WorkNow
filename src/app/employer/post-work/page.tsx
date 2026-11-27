"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { APPROVED_CATEGORIES } from "@/config/categories";
import { getDistinctCities } from "@/config/locations";
import { useLanguage } from "@/hooks/useLanguage";
import { TopUtilityBar } from "@/components/shared/AppShell";
import { jobsApi } from "@/services/api";
import type { PaymentMethod, PaymentTimeline, SkillCategory } from "@/types/domain";

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export default function PostWorkPage() {
  const router = useRouter();
  const { tr } = useLanguage();
  const cities = getDistinctCities();

  const [skillSlug, setSkillSlug] = useState<SkillCategory>("carpenter");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [workersRequired, setWorkersRequired] = useState(1);
  const [city, setCity] = useState("Delhi");
  const [locality, setLocality] = useState("Civil Lines");
  const [approximateArea, setApproximateArea] = useState("");
  const [privateWorksiteAddress, setPrivateWorksiteAddress] = useState("");
  const [startDate, setStartDate] = useState(getTomorrowIso());
  const [startTime, setStartTime] = useState("09:00");
  const [durationHours, setDurationHours] = useState(4);
  const [wagePerWorker, setWagePerWorker] = useState(700);
  const [toolsRequired, setToolsRequired] = useState(false);
  const [toolsDescription, setToolsDescription] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash_or_upi");
  const [paymentTimeline, setPaymentTimeline] = useState<PaymentTimeline>("same_day");
  const [safetyRequirements, setSafetyRequirements] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCityObj = cities.find((c) => c.city === city) ?? cities[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await jobsApi.create({
        skillSlug,
        title,
        description,
        workersRequired,
        city,
        locality,
        approximateArea,
        privateWorksiteAddress,
        startDate,
        startTime,
        durationHours,
        wagePerWorker,
        toolsRequired,
        toolsDescription: toolsRequired ? toolsDescription : undefined,
        paymentMethod,
        paymentTimeline,
        safetyRequirements: safetyRequirements || undefined,
      });
      router.push(`/employer/jobs/${res.job.id}?matched=${res.matchedWorkersCount}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post requirement");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white pb-12">
      <TopUtilityBar title={tr("postRequirement")} subtitle={tr("postRequirementIntro")} />

      <main className="mx-auto max-w-xl px-4 py-5">
        <Link
          href="/employer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B]"
        >
          <ArrowLeft className="h-4 w-4" />
          {tr("backDashboard")}
        </Link>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="field-skillSlug" className="block text-sm font-medium text-[#17211B]">
                {tr("professionRequired")}
              </label>
              <select id="field-skillSlug"
                value={skillSlug}
                onChange={(e) => setSkillSlug(e.target.value as SkillCategory)}
                className="mt-1 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                {APPROVED_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.nameEn} ({c.nameHi})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="field-workersRequired" className="block text-sm font-medium text-[#17211B]">
                {tr("workerCount")}
              </label>
              <input id="field-workersRequired"
                type="number"
                min={1}
                max={50}
                required
                value={workersRequired}
                onChange={(e) => setWorkersRequired(Number(e.target.value))}
                className="mt-1 h-12 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="field-title" className="block text-sm font-medium text-[#17211B]">{tr("jobTitle")}</label>
            <input id="field-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Loading and Unloading / Furniture Assembly"
              className="mt-1 h-12 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="field-description" className="block text-sm font-medium text-[#17211B]">
              {tr("workDescription")}
            </label>
            <textarea id="field-description"
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Clearly describe the tasks, floor/lift details, and materials provided..."
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] p-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="field-city" className="block text-sm font-medium text-[#17211B]">City *</label>
              <select id="field-city"
                value={city}
                onChange={(e) => {
                  const next = e.target.value;
                  setCity(next);
                  const found = cities.find((c) => c.city === next);
                  if (found?.localities[0]) setLocality(found.localities[0].locality);
                }}
                className="mt-1 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                {cities.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="field-locality" className="block text-sm font-medium text-[#17211B]">Locality *</label>
              <select id="field-locality"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="mt-1 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                {selectedCityObj.localities.map((loc) => (
                  <option key={loc.id} value={loc.locality}>
                    {loc.locality}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="field-approximateArea" className="block text-sm font-medium text-[#17211B]">
              {tr("publicArea")}
            </label>
            <input id="field-approximateArea"
              type="text"
              required
              value={approximateArea}
              onChange={(e) => setApproximateArea(e.target.value)}
              placeholder="e.g. Near Civil Lines Metro Gate 2"
              className="mt-1 h-12 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="field-privateWorksiteAddress" className="block text-sm font-medium text-[#17211B]">
              {tr("privateArea")}
            </label>
            <input id="field-privateWorksiteAddress"
              type="text"
              required
              value={privateWorksiteAddress}
              onChange={(e) => setPrivateWorksiteAddress(e.target.value)}
              placeholder="House/Shop/PG number, lane, landmark"
              className="mt-1 h-12 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="field-startDate" className="block text-xs font-medium text-[#17211B]">{tr("startDate")}</label>
              <input id="field-startDate"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] px-2.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor="field-startTime" className="block text-xs font-medium text-[#17211B]">{tr("startTime")}</label>
              <input id="field-startTime"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] px-2.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor="field-durationHours" className="block text-xs font-medium text-[#17211B]">{tr("durationHours")}</label>
              <input id="field-durationHours"
                type="number"
                min={1}
                max={24}
                step={0.5}
                required
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
                className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] px-2.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="field-wagePerWorker" className="block text-xs font-medium text-[#17211B]">
                {tr("wageWorker")}
              </label>
              <input id="field-wagePerWorker"
                type="number"
                min={100}
                step={50}
                required
                value={wagePerWorker}
                onChange={(e) => setWagePerWorker(Number(e.target.value))}
                className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] px-2.5 text-sm font-semibold"
              />
            </div>
            <div>
              <label htmlFor="field-paymentMethod" className="block text-xs font-medium text-[#17211B]">{tr("paymentMethod")}</label>
              <select id="field-paymentMethod"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-2 text-xs"
              >
                <option value="cash_or_upi">Cash or UPI</option>
                <option value="cash">Cash only</option>
                <option value="upi">UPI only</option>
              </select>
            </div>
            <div>
              <label htmlFor="field-paymentTimeline" className="block text-xs font-medium text-[#17211B]">{tr("paymentTimeline")}</label>
              <select id="field-paymentTimeline"
                value={paymentTimeline}
                onChange={(e) => setPaymentTimeline(e.target.value as PaymentTimeline)}
                className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-2 text-xs"
              >
                <option value="same_day">Same day</option>
                <option value="next_day">Next day</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] p-3">
            <label className="flex items-center gap-2 text-sm font-medium text-[#17211B]">
              <input
                type="checkbox"
                checked={toolsRequired}
                onChange={(e) => setToolsRequired(e.target.checked)}
                className="h-4 w-4 accent-[#16803C]"
              />
              {tr("bringTools")}
            </label>
            {toolsRequired && (
              <input
                type="text"
                value={toolsDescription}
                onChange={(e) => setToolsDescription(e.target.value)}
                placeholder="Specify required tools (e.g. Pipe wrench, drill)"
                className="mt-2 h-11 w-full rounded-xl border border-[#E5E7EB] px-3 text-xs"
              />
            )}
          </div>

          <div>
            <label htmlFor="field-safetyRequirements" className="block text-sm font-medium text-[#17211B]">
              {tr("safetyOptional")}
            </label>
            <input id="field-safetyRequirements"
              type="text"
              value={safetyRequirements}
              onChange={(e) => setSafetyRequirements(e.target.value)}
              placeholder="e.g. Insulated tools required, gate ID check"
              className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-12 w-full rounded-xl bg-[#16803C] text-base font-bold text-white disabled:opacity-50"
          >
            {submitting
              ? "Posting & Matching Workers..."
              : `Post Work (${workersRequired} worker${workersRequired > 1 ? "s" : ""} • ₹${
                  wagePerWorker * workersRequired
                } total)`}
          </button>
        </form>
      </main>
    </div>
  );
}
