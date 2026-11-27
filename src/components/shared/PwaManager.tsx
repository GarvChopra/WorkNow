"use client";

import { Download, RefreshCw, Share, WifiOff, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import { usePwaInstall } from "@/hooks/usePwaInstall";

/**
 * Lightweight, non-intrusive PWA lifecycle manager:
 * - Registers /sw.js
 * - Shows offline banner when connection drops
 * - Shows one-tap "Install WorkNow" bar when supported (Android Chrome/Edge) or iOS Add-to-Home hint
 * - Shows "Update available" prompt when a new deployment ships
 */
export function PwaManager() {
  const { lang } = useLanguage();
  const { canPromptInstall, isIos, updateAvailable, promptInstall, applyUpdate } =
    usePwaInstall();

  const [dismissed, setDismissed] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOffline(!window.navigator.onLine);
    try {
      if (window.sessionStorage.getItem("worknow_pwa_dismissed") === "1") {
        setDismissed(true);
      }
    } catch {
      // ignore
    }

    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  function handleDismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem("worknow_pwa_dismissed", "1");
    } catch {
      // ignore
    }
  }

  return (
    <>
      {isOffline && (
        <div
          role="status"
          className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-900"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {lang === "hi"
              ? "ऑफ़लाइन हैं — नए काम और बुकिंग के लिए इंटरनेट जोड़ें"
              : "Offline — reconnect to load live jobs and bookings"}
          </span>
        </div>
      )}

      {updateAvailable && (
        <div
          role="status"
          className="fixed left-3 right-3 top-3 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-[#16803C] bg-[#EAF6EC] px-3.5 py-2.5 text-xs text-[#17211B]"
        >
          <span className="font-semibold">
            {lang === "hi" ? "WorkNow का नया अपडेट उपलब्ध है" : "New WorkNow update ready"}
          </span>
          <button
            type="button"
            onClick={applyUpdate}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#16803C] px-3 font-bold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {lang === "hi" ? "अपडेट करें" : "Update"}
          </button>
        </div>
      )}

      {!dismissed && (canPromptInstall || isIos) && (
        <div className="border-b border-[#E5E7EB] bg-[#EAF6EC] px-3 py-2 text-xs text-[#17211B]">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {canPromptInstall ? (
                <Download className="h-4 w-4 shrink-0 text-[#16803C]" aria-hidden="true" />
              ) : (
                <Share className="h-4 w-4 shrink-0 text-[#16803C]" aria-hidden="true" />
              )}
              <span className="font-medium">
                {canPromptInstall
                  ? lang === "hi"
                    ? "फ़ोन पर WorkNow ऐप इंस्टॉल करें"
                    : "Install WorkNow app on your phone"
                  : lang === "hi"
                    ? "iPhone पर जोड़ें: Share दबाएं → Add to Home Screen"
                    : "Install on iPhone: tap Share → Add to Home Screen"}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {canPromptInstall && (
                <button
                  type="button"
                  onClick={() => void promptInstall()}
                  className="inline-flex h-9 items-center rounded-xl bg-[#16803C] px-3 font-bold text-white"
                >
                  {lang === "hi" ? "इंस्टॉल करें" : "Install App"}
                </button>
              )}
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss install banner"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#64748B]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
