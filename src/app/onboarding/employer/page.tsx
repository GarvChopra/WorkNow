"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { getDistinctCities } from "@/config/locations";
import { useLanguage } from "@/hooks/useLanguage";
import { LanguageButton } from "@/components/worknow-ui/presentation";
import { onboardingApi } from "@/services/api";
import type { EmployerType } from "@/types/domain";

const EMPLOYER_TYPES: Array<{ value: EmployerType; label: string; hi: string }> = [
  { value: "individual", label: "Individual Customer", hi: "व्यक्तिगत ग्राहक" },
  { value: "property_manager", label: "Property / PG Manager", hi: "संपत्ति या पीजी प्रबंधक" },
  { value: "contractor", label: "Contractor", hi: "ठेकेदार" },
  { value: "local_business", label: "Local Business", hi: "स्थानीय व्यवसाय" },
  { value: "shopkeeper", label: "Shopkeeper", hi: "दुकानदार" },
  { value: "event_organiser", label: "Event Organiser", hi: "कार्यक्रम आयोजक" },
];

export default function EmployerOnboardingPage() {
  const router = useRouter();
  const { lang, tr } = useLanguage();
  const [step, setStep] = useState(1);
  const cities = getDistinctCities();

  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [employerType, setEmployerType] = useState<EmployerType>("property_manager");
  const [currentCity, setCurrentCity] = useState("Delhi");
  const [currentLocality, setCurrentLocality] = useState("Civil Lines");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCityObj = cities.find((c) => c.city === currentCity) ?? cities[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step === 1) { setStep(2); return; }
    setSubmitting(true);
    setError(null);
    try {
      await onboardingApi.completeEmployer({
        fullName,
        preferredLanguage: lang,
        businessName: businessName || undefined,
        employerType,
        currentCity,
        currentLocality,
      });
      router.push("/employer");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete registration");
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-white px-4 py-6">
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex justify-end"><LanguageButton /></div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#16803C]">
          {lang === "hi" ? `चरण ${step} / 2` : `Step ${step} of 2`}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#17211B]">{tr("employerSetup")}</h1>
        <p className="mt-1 text-xs text-[#64748B]">
          {tr("employerIntro")}
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {step === 1 ? <>
          <div>
            <label htmlFor="field-fullName" className="block text-sm font-medium text-[#17211B]">{tr("fullName")}</label>
            <input id="field-fullName"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Rajesh Sharma"
              className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] px-3"
            />
          </div>

          <div>
            <label htmlFor="field-businessName" className="block text-sm font-medium text-[#17211B]">
              {tr("businessName")}
            </label>
            <input id="field-businessName"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. North Campus Residency PG"
              className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] px-3"
            />
          </div>

          <div>
            <label htmlFor="field-employerType" className="block text-sm font-medium text-[#17211B]">{tr("employerType")}</label>
            <select id="field-employerType"
              value={employerType}
              onChange={(e) => setEmployerType(e.target.value as EmployerType)}
              className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
            >
              {EMPLOYER_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {lang === "hi" ? item.hi : item.label}
                </option>
              ))}
            </select>
          </div>

          </> : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="field-currentCity" className="block text-sm font-medium text-[#17211B]">{tr("city")}</label>
              <select id="field-currentCity"
                value={currentCity}
                onChange={(e) => {
                  const next = e.target.value;
                  setCurrentCity(next);
                  const found = cities.find((c) => c.city === next);
                  if (found?.localities[0]) setCurrentLocality(found.localities[0].locality);
                }}
                className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                {cities.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="field-currentLocality" className="block text-sm font-medium text-[#17211B]">{tr("locality")}</label>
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
          </div>}
          {step === 2 && <button type="button" onClick={() => setStep(1)} className="min-h-11 text-sm font-semibold text-[#126930]">{tr("back")}</button>}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 h-12 w-full rounded-xl bg-[#16803C] text-base font-semibold text-white disabled:opacity-50"
          >
            {tr(submitting ? "saving" : step === 1 ? "locationNext" : "finishEmployer")}
          </button>
        </form>
      </div>
    </main>
  );
}
