"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { getDistinctCities } from "@/config/locations";
import { onboardingApi } from "@/services/api";
import type { EmployerType } from "@/types/domain";

const EMPLOYER_TYPES: Array<{ value: EmployerType; label: string }> = [
  { value: "individual", label: "Individual Customer" },
  { value: "property_manager", label: "Property / PG Manager" },
  { value: "contractor", label: "Contractor" },
  { value: "local_business", label: "Local Business" },
  { value: "shopkeeper", label: "Shopkeeper" },
  { value: "event_organiser", label: "Event Organiser" },
];

export default function EmployerOnboardingPage() {
  const router = useRouter();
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
    setSubmitting(true);
    setError(null);
    try {
      await onboardingApi.completeEmployer({
        fullName,
        preferredLanguage: "en",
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
        <p className="text-xs font-semibold uppercase tracking-wide text-[#16803C]">
          Employer Setup
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#17211B]">Complete Your Profile</h1>
        <p className="mt-1 text-xs text-[#64748B]">
          Post single or multi-worker requirements for local skilled jobs.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#17211B]">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Rajesh Sharma"
              className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] px-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#17211B]">
              Business / Property Name (Optional)
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. North Campus Residency PG"
              className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] px-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#17211B]">Employer Type *</label>
            <select
              value={employerType}
              onChange={(e) => setEmployerType(e.target.value as EmployerType)}
              className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
            >
              {EMPLOYER_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#17211B]">City</label>
              <select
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
              <label className="block text-sm font-medium text-[#17211B]">Locality</label>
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
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 h-12 w-full rounded-xl bg-[#16803C] text-base font-semibold text-white disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Continue to Find Workers"}
          </button>
        </form>
      </div>
    </main>
  );
}
