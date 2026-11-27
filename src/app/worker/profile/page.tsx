"use client";

import { Compass, LocateFixed, MapPin } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { getDistinctCities } from "@/config/locations";
import { findNearestCuratedLocation } from "@/lib/geo";
import { TopUtilityBar, WorkerBottomNav } from "@/components/shared/AppShell";
import { PassportCard } from "@/components/shared/PassportCard";
import { useLanguage } from "@/hooks/useLanguage";
import { passportApi, workerApi } from "@/services/api";
import type { LocalCitySummary, WorkPassportView } from "@/types/domain";

export default function WorkerProfilePage() {
  const { lang, tr } = useLanguage();
  const cities = getDistinctCities();

  const [passport, setPassport] = useState<WorkPassportView | null>(null);
  const [city, setCity] = useState("Delhi");
  const [locality, setLocality] = useState("Civil Lines");
  const [localSummary, setLocalSummary] = useState<LocalCitySummary | null>(null);
  const [savingCity, setSavingCity] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await passportApi.get("me");
      setPassport(res.passport);
      setCity(res.passport.currentCity);
      setLocality(res.passport.currentLocality);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Work Passport");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedCityObj = cities.find((c) => c.city === city) ?? cities[0];

  async function handleNewCityUpdate(e: React.FormEvent) {
    e.preventDefault();
    setSavingCity(true);
    setError(null);
    setNotice(null);
    try {
      const res = await workerApi.updateLocation({ city, locality });
      setLocalSummary(res.localSummary);
      setNotice(
        `Location updated to ${locality}, ${city}. Your Work Passport & history remain intact. ${res.localSummary.openJobsCount} open job(s) found here.`
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not switch city");
    } finally {
      setSavingCity(false);
    }
  }

  function handleUseGps() {
    if (!navigator.geolocation) {
      setError("Browser geolocation is unavailable on this device. Select manually.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestCuratedLocation(
          pos.coords.latitude,
          pos.coords.longitude
        );
        setCity(nearest.location.city);
        setLocality(nearest.location.locality);
        setNotice(
          `Detected nearest locality: ${nearest.location.locality}, ${nearest.location.city}. Click "Activate New City" to save.`
        );
      },
      () => {
        setError("Location permission denied. Please choose your city & locality manually.");
      }
    );
  }

  return (
    <div className="min-h-screen bg-white pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <TopUtilityBar
        title={`${tr("navProfile")} & ${tr("workPassport")}`}
        subtitle={tr("newCityMode")}
      />

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-5 sm:px-6">
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="rounded-xl border border-[#16803C]/30 bg-[#EAF6EC] p-3 text-xs font-medium text-[#16803C]">
            {notice}
          </div>
        )}

        {/* New City Mode Card */}
        <section
          id="new-city-mode"
          className="rounded-xl border border-[#16803C]/40 bg-white p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-base font-bold text-[#17211B]">
                <Compass className="h-5 w-5 text-[#16803C]" />
                {tr("newCityMode")}
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {lang === "hi" ? "नए शहर में अपना इलाका चुनें। आपका वर्क पासपोर्ट साथ रहेगा।" : "Choose your new locality. Your Work Passport stays with you."}
              </p>
            </div>
          </div>

          <form onSubmit={handleNewCityUpdate} className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="field-city" className="block text-xs font-medium text-[#17211B]">{tr("city")}</label>
                <select id="field-city"
                  value={city}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCity(next);
                    const found = cities.find((c) => c.city === next);
                    if (found?.localities[0]) setLocality(found.localities[0].locality);
                  }}
                  className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-2.5 text-xs"
                >
                  {cities.map((c) => (
                    <option key={c.city} value={c.city}>
                      {c.city} ({c.isOperational ? "Operational" : "Demo"})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="field-locality" className="block text-xs font-medium text-[#17211B]">{tr("locality")}</label>
                <select id="field-locality"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-2.5 text-xs"
                >
                  {selectedCityObj.localities.map((loc) => (
                    <option key={loc.id} value={loc.locality}>
                      {loc.locality}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleUseGps}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] px-3 text-xs font-medium text-[#17211B]"
              >
                <LocateFixed className="h-4 w-4 text-[#16803C]" />
                {lang === "hi" ? "GPS से पता करें" : "Use GPS"}
              </button>
              <button
                type="submit"
                disabled={savingCity}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#16803C] px-4 text-xs font-bold text-white disabled:opacity-50"
              >
                <MapPin className="h-4 w-4" />
                {savingCity ? tr("saving") : tr("changeLocation")}
              </button>
            </div>
          </form>

          {localSummary && (
            <div className="mt-3 rounded-xl bg-[#EAF6EC]/60 p-3 text-xs text-[#17211B]">
              <p className="font-semibold">
                {localSummary.city} Summary{" "}
                {localSummary.isDemoLocation ? "(Demo City)" : "(Operational)"}
              </p>
              <p className="mt-0.5 text-[#64748B]">
                {tr("openOpportunities")} {localSummary.openJobsCount} • Verified employers:{" "}
                {localSummary.verifiedEmployersCount}
              </p>
            </div>
          )}
        </section>

        {/* Full Portable Work Passport */}
        {passport ? (
          <PassportCard passport={passport} />
        ) : (
          <p className="py-6 text-center text-sm text-[#64748B]">{tr("loading")}</p>
        )}
      </main>

      <WorkerBottomNav />
    </div>
  );
}
