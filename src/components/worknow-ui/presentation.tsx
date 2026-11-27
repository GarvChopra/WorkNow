"use client";

import { createContext, useContext, useEffect } from "react";
import type { ReactNode } from "react";
import { useLanguage } from "@/hooks/useLanguage";

type AppMode = "demo" | "supabase";
const AppModeContext = createContext<AppMode>("demo");

export function PresentationProvider({ mode, children }: { mode: AppMode; children: ReactNode }) {
  const { lang } = useLanguage();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return <AppModeContext.Provider value={mode}>{children}</AppModeContext.Provider>;
}

export function usePresentationMode() {
  return useContext(AppModeContext);
}

export function LanguageButton() {
  const { lang, toggleLang } = useLanguage();
  return <button type="button" onClick={toggleLang} lang={lang === "hi" ? "en" : "hi"}
    className="min-h-11 rounded-xl border border-[#E5E7EB] px-3 text-sm font-semibold">
    {lang === "hi" ? "English" : "हिंदी"}
  </button>;
}