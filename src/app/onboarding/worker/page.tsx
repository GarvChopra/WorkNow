"use client";

import { useRouter } from "next/navigation";
import { Check, MapPin, Wrench } from "lucide-react";
import { useState } from "react";
import { APPROVED_CATEGORIES } from "@/config/categories";
import { getDistinctCities } from "@/config/locations";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { onboardingApi } from "@/services/api";
import type { SkillCategory } from "@/types/domain";

export default function WorkerOnboardingPage() {
  const router = useRouter();
  const cities = getDistinctCities();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<"en" | "hi">("en");
  const [primarySkill, setPrimarySkill] = useState<SkillCategory>("carpenter");
  const [additionalSkills, setAdditionalSkills] = useState<SkillCategory[]>([]);
  const [yearsOfExperience, setYearsOfExperience] = useState(2);
  const [currentCity, setCurrentCity] = useState("Delhi");
  const [currentLocality, setCurrentLocality] = useState("Civil Lines");
  const [homeCity, setHomeCity] = useState("");
  const [preferredRadiusKm, setPreferredRadiusKm] = useState(10);
  const [expectedDailyWage, setExpectedDailyWage] = useState(650);
  const [hasOwnTools, setHasOwnTools] = useState(true);
  const [toolsText, setToolsText] = useState("Hammer, Screwdriver Set");
  const [isAdultConfirmed, setIsAdultConfirmed] = useState(false);
  const [locationConsentGranted, setLocationConsentGranted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCityObj = cities.find((c) => c.city === currentCity) ?? cities[0];

  function toggleAdditionalSkill(slug: SkillCategory) {
    if (slug === primarySkill) return;
    setAdditionalSkills((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdultConfirmed || !locationConsentGranted) {
      setError("Please confirm 18+ eligibility and location-sharing consent.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onboardingApi.completeWorker({
        fullName,
        preferredLanguage,
        primarySkill,
        additionalSkills,
        yearsOfExperience,
        currentCity,
        currentLocality,
        homeCity: homeCity || currentCity,
        preferredRadiusKm,
        expectedDailyWage,
        hasOwnTools,
        toolsList: hasOwnTools
          ? toolsText
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
        isAdultConfirmed: true,
        locationConsentGranted: true,
      });
      router.push("/worker");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Onboarding failed");
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-white px-4 py-6">
      <div className="mx-auto max-w-md">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#16803C]">
          Worker Setup • Step {step} of 3
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#17211B]">
          Create Your Work Passport
        </h1>
        <p className="mt-1 text-xs text-[#64748B]">
          No resume or degree needed. Only essential work details.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {step === 1 && (
            <>
              <div>
                <label className="block text-sm font-medium text-[#17211B]">
                  Full Name / पूरा नाम *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] px-3 text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#17211B]">
                  Preferred Language / भाषा
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(["en", "hi"] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setPreferredLanguage(l)}
                      className={`h-11 rounded-xl border text-sm font-medium ${
                        preferredLanguage === l
                          ? "border-[#16803C] bg-[#EAF6EC] text-[#16803C]"
                          : "border-[#E5E7EB] text-[#64748B]"
                      }`}
                    >
                      {l === "en" ? "English" : "हिंदी (Hindi)"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#17211B]">
                  Primary Skill / मुख्य काम *
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {APPROVED_CATEGORIES.map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => {
                        setPrimarySkill(cat.slug);
                        setAdditionalSkills((prev) => prev.filter((s) => s !== cat.slug));
                      }}
                      className={`flex min-h-[52px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                        primarySkill === cat.slug
                          ? "border-[#16803C] bg-[#EAF6EC] text-[#16803C]"
                          : "border-[#E5E7EB] text-[#17211B]"
                      }`}
                    >
                      <CategoryIcon slug={cat.slug} className="h-4 w-4 shrink-0" />
                      <span>
                        {cat.nameEn}
                        <span className="block text-[11px] font-normal text-[#64748B]">
                          {cat.nameHi}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={fullName.trim().length < 2}
                onClick={() => setStep(2)}
                className="h-12 w-full rounded-xl bg-[#16803C] text-base font-semibold text-white disabled:opacity-50"
              >
                Next: Skills & Tools
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <label className="block text-sm font-medium text-[#17211B]">
                  Additional Skills (Optional)
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {APPROVED_CATEGORIES.filter((c) => c.slug !== primarySkill).map((cat) => {
                    const selected = additionalSkills.includes(cat.slug);
                    return (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => toggleAdditionalSkill(cat.slug)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-medium ${
                          selected
                            ? "border-[#16803C] bg-[#EAF6EC] text-[#16803C]"
                            : "border-[#E5E7EB] text-[#17211B]"
                        }`}
                      >
                        <span>{cat.nameEn}</span>
                        {selected && <Check className="h-4 w-4" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#17211B]">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={yearsOfExperience}
                    onChange={(e) => setYearsOfExperience(Number(e.target.value))}
                    className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] px-3"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#17211B]">
                    Expected Daily Wage (₹)
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={50}
                    value={expectedDailyWage}
                    onChange={(e) => setExpectedDailyWage(Number(e.target.value))}
                    className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] px-3"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] p-3">
                <label className="flex items-center gap-2.5 text-sm font-medium text-[#17211B]">
                  <input
                    type="checkbox"
                    checked={hasOwnTools}
                    onChange={(e) => setHasOwnTools(e.target.checked)}
                    className="h-5 w-5 accent-[#16803C]"
                  />
                  <Wrench className="h-4 w-4 text-[#16803C]" />
                  I carry my own tools / मेरे पास अपने औजार हैं
                </label>
                {hasOwnTools && (
                  <input
                    type="text"
                    value={toolsText}
                    onChange={(e) => setToolsText(e.target.value)}
                    placeholder="Comma-separated tools (e.g. Hammer, Drill)"
                    className="mt-2.5 h-11 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-12 rounded-xl border border-[#E5E7EB] text-sm font-semibold text-[#64748B]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="h-12 rounded-xl bg-[#16803C] text-sm font-semibold text-white"
                >
                  Next: Location
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <label className="block text-sm font-medium text-[#17211B]">
                  Current City / वर्तमान शहर
                </label>
                <select
                  value={currentCity}
                  onChange={(e) => {
                    const nextCity = e.target.value;
                    setCurrentCity(nextCity);
                    const found = cities.find((c) => c.city === nextCity);
                    if (found?.localities[0]) {
                      setCurrentLocality(found.localities[0].locality);
                    }
                  }}
                  className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
                >
                  {cities.map((c) => (
                    <option key={c.city} value={c.city}>
                      {c.city} ({c.isOperational ? "Operational" : "Demo City"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#17211B]">
                  Current Locality / इलाका
                </label>
                <select
                  value={currentLocality}
                  onChange={(e) => setCurrentLocality(e.target.value)}
                  className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
                >
                  {selectedCityObj.localities.map((loc) => (
                    <option key={loc.id} value={loc.locality}>
                      {loc.locality}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#17211B]">
                    Home City (Optional)
                  </label>
                  <input
                    type="text"
                    value={homeCity}
                    onChange={(e) => setHomeCity(e.target.value)}
                    placeholder="e.g. Patna"
                    className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#17211B]">
                    Work Radius (km)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={preferredRadiusKm}
                    onChange={(e) => setPreferredRadiusKm(Number(e.target.value))}
                    className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-[#E5E7EB] bg-[#EAF6EC]/50 p-3 text-xs text-[#17211B]">
                <label className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={isAdultConfirmed}
                    onChange={(e) => setIsAdultConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#16803C]"
                  />
                  <span>I confirm that I am 18 years or older (adult worker eligibility).</span>
                </label>
                <label className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={locationConsentGranted}
                    onChange={(e) => setLocationConsentGranted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#16803C]"
                  />
                  <span>
                    <MapPin className="mr-1 inline h-3.5 w-3.5 text-[#16803C]" />I consent to
                    sharing my chosen locality for nearby work matching (no continuous GPS tracking).
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-12 rounded-xl border border-[#E5E7EB] text-sm font-semibold text-[#64748B]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 rounded-xl bg-[#16803C] text-sm font-semibold text-white disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Finish Setup"}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </main>
  );
}
