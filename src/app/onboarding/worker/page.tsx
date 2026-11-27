"use client";

import { useRouter } from "next/navigation";
import { Check, MapPin, Wrench } from "lucide-react";
import { useState } from "react";
import { APPROVED_CATEGORIES } from "@/config/categories";
import { getDistinctCities } from "@/config/locations";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { LanguageButton } from "@/components/worknow-ui/presentation";
import { useLanguage } from "@/hooks/useLanguage";
import { onboardingApi } from "@/services/api";
import type { SkillCategory } from "@/types/domain";

export default function WorkerOnboardingPage() {
  const router = useRouter();
  const { lang, setLang, tr } = useLanguage();
  const cities = getDistinctCities();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState("");
  const [primarySkill, setPrimarySkill] = useState<SkillCategory>("carpenter");
  const [additionalSkills, setAdditionalSkills] = useState<SkillCategory[]>([]);
  const [yearsOfExperience, setYearsOfExperience] = useState(2);
  const [currentCity, setCurrentCity] = useState("Delhi");
  const [currentLocality, setCurrentLocality] = useState("Civil Lines");
  const [homeCity, setHomeCity] = useState("");
  const [preferredRadiusKm, setPreferredRadiusKm] = useState(10);
  const [expectedDailyWage, setExpectedDailyWage] = useState(650);
  const [hasOwnTools, setHasOwnTools] = useState(true);
  const [toolsText, setToolsText] = useState("");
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
      setError(tr("consentRequired"));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onboardingApi.completeWorker({
        fullName,
        preferredLanguage: lang,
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
        <div className="mb-4 flex justify-end"><LanguageButton /></div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#16803C]">
          {lang === "hi" ? `चरण ${step} / 3` : `Step ${step} of 3`}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#17211B]">
          {tr("setupTitle")}
        </h1>
        <p className="mt-1 text-xs text-[#64748B]">
          {tr("setupIntro")}
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {step === 1 && (
            <>
              <div>
                <label htmlFor="field-fullName" className="block text-sm font-medium text-[#17211B]">
                  {tr("fullName")}
                </label>
                <input id="field-fullName"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] px-3 text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#17211B]">
                  {tr("language")}
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(["en", "hi"] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={lang === l}
                      onClick={() => setLang(l)}
                      className={`h-11 rounded-xl border text-sm font-medium ${
                        lang === l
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
                  {tr("mainSkill")}
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {APPROVED_CATEGORIES.map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      aria-pressed={primarySkill === cat.slug}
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
                        {lang === "hi" ? cat.nameHi : cat.nameEn}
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
                {tr("skillsNext")}
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <label className="block text-sm font-medium text-[#17211B]">
                  {tr("otherSkills")}
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {APPROVED_CATEGORIES.filter((c) => c.slug !== primarySkill).map((cat) => {
                    const selected = additionalSkills.includes(cat.slug);
                    return (
                      <button
                        key={cat.slug}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleAdditionalSkill(cat.slug)}
                        className={`flex min-h-11 items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-medium ${
                          selected
                            ? "border-[#16803C] bg-[#EAF6EC] text-[#16803C]"
                            : "border-[#E5E7EB] text-[#17211B]"
                        }`}
                      >
                        <span>{lang === "hi" ? cat.nameHi : cat.nameEn}</span>
                        {selected && <Check className="h-4 w-4" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="field-yearsOfExperience" className="block text-sm font-medium text-[#17211B]">
                    {tr("experience")}
                  </label>
                  <input id="field-yearsOfExperience"
                    type="number"
                    min={0}
                    max={60}
                    value={yearsOfExperience}
                    onChange={(e) => setYearsOfExperience(Number(e.target.value))}
                    className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] px-3"
                  />
                </div>
                <div>
                  <label htmlFor="field-expectedDailyWage" className="block text-sm font-medium text-[#17211B]">
                    {tr("dailyWage")}
                  </label>
                  <input id="field-expectedDailyWage"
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
                  {tr("ownTools")}
                </label>
                {hasOwnTools && (
                  <input
                    type="text"
                    value={toolsText}
                    aria-label={tr("toolsList")}
                    onChange={(e) => setToolsText(e.target.value)}
                    placeholder={lang === "hi" ? "जैसे हथौड़ा, ड्रिल" : "For example, hammer, drill"}
                    className="mt-2.5 h-11 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-12 rounded-xl border border-[#E5E7EB] text-sm font-semibold text-[#64748B]"
                >{tr("back")}
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="h-12 rounded-xl bg-[#16803C] text-sm font-semibold text-white"
                >
                  {tr("locationNext")}
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <label htmlFor="field-currentCity" className="block text-sm font-medium text-[#17211B]">
                  {tr("city")}
                </label>
                <select id="field-currentCity"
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
                      {c.city}{!c.isOperational && (lang === "hi" ? " (डेमो शहर)" : " (Demo city)")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="field-currentLocality" className="block text-sm font-medium text-[#17211B]">
                  {tr("locality")}
                </label>
                <select id="field-currentLocality"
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
                  <label htmlFor="field-homeCity" className="block text-sm font-medium text-[#17211B]">
                    {tr("homeCity")}
                  </label>
                  <input id="field-homeCity"
                    type="text"
                    value={homeCity}
                    onChange={(e) => setHomeCity(e.target.value)}
                    placeholder="e.g. Patna"
                    className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="field-preferredRadiusKm" className="block text-sm font-medium text-[#17211B]">
                    {tr("workRadius")}
                  </label>
                  <input id="field-preferredRadiusKm"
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
                <label className="flex min-h-11 items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={isAdultConfirmed}
                    onChange={(e) => setIsAdultConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#16803C]"
                  />
                  <span>{tr("adultConsent")}</span>
                </label>
                <label className="flex min-h-11 items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={locationConsentGranted}
                    onChange={(e) => setLocationConsentGranted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#16803C]"
                  />
                  <span>
                    <MapPin aria-hidden="true" className="mr-1 inline h-3.5 w-3.5 text-[#16803C]" />{tr("locationConsent")}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-12 rounded-xl border border-[#E5E7EB] text-sm font-semibold text-[#64748B]"
                >{tr("back")}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 rounded-xl bg-[#16803C] text-sm font-semibold text-white disabled:opacity-50"
                >
                  {tr(submitting ? "saving" : "finishSetup")}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </main>
  );
}
