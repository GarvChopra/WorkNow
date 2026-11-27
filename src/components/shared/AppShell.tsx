"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Languages,
  LogOut,
} from "lucide-react";
import { useId, useState } from "react";
import { usePresentationMode } from "@/components/worknow-ui/presentation";
import { BottomNavigation } from "@/components/worknow-ui/navigation";
import { useLanguage } from "@/hooks/useLanguage";
import { useNotifications } from "@/hooks/useNotifications";
import { authApi } from "@/services/api";

export function TopUtilityBar({
  title,
  subtitle,
  showNotifications = true,
  appMode,
}: {
  title: string;
  subtitle?: string;
  showNotifications?: boolean;
  appMode?: "demo" | "supabase";
}) {
  const { lang, toggleLang, tr } = useLanguage();
  const router = useRouter();
  const presentationMode = usePresentationMode();
  const { notifications, unreadCount, markAllRead } = useNotifications(showNotifications);
  const notificationId = useId();
  const [notifOpen, setNotifOpen] = useState(false);

  async function handleLogout() {
    await authApi.logout();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white">
      {(appMode ?? presentationMode) === "demo" && (
        <div className="bg-[#EAF6EC] px-4 py-1.5 text-center text-xs font-medium text-[#16803C]">
          {tr("demoBanner")}
        </div>
      )}
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold text-[#17211B]">{title}</h1>
          {subtitle && <p className="truncate text-xs text-[#64748B]">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#17211B]"
            aria-label={lang === "en" ? "हिंदी" : "English"}
          >
            <Languages className="h-4 w-4 text-[#16803C]" />
            {lang === "en" ? "हिंदी" : "EN"}
          </button>

          {showNotifications && (
            <div className="relative">
              <button
                type="button"
                id={`${notificationId}-trigger`}
                onClick={() => setNotifOpen((v) => !v)}
                onKeyDown={(event) => { if (event.key === "Escape") setNotifOpen(false); }}
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#17211B]"
                aria-label={lang === "hi" ? "सूचनाएँ" : "Notifications"}
                aria-expanded={notifOpen}
                aria-controls={notifOpen ? notificationId : undefined}
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#16803C] px-1 text-[11px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div id={notificationId} onKeyDown={(event) => { if (event.key === "Escape") { setNotifOpen(false); document.getElementById(`${notificationId}-trigger`)?.focus(); } }} className="fixed inset-x-4 top-auto mt-2 sm:absolute sm:inset-x-auto sm:right-0 sm:w-80 rounded-xl border border-[#E5E7EB] bg-white p-3 shadow-sm">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#17211B]">
                      {lang === "hi" ? "सूचनाएँ" : "Notifications"} ({unreadCount})
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void markAllRead()}
                        className="text-xs font-medium text-[#16803C]"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#64748B]">
                        {lang === "hi" ? "अभी कोई सूचना नहीं है।" : "No notifications yet."}
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl border p-2.5 text-xs ${
                            n.isRead
                              ? "border-[#E5E7EB] bg-white"
                              : "border-[#16803C]/30 bg-[#EAF6EC]"
                          }`}
                        >
                          <p className="font-semibold text-[#17211B]">
                            {lang === "hi" ? n.titleHi : n.titleEn}
                          </p>
                          <p className="mt-0.5 text-[#64748B]">
                            {lang === "hi" ? n.bodyHi : n.bodyEn}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex h-11 items-center gap-1 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#64748B]"
            aria-label={tr("logout")}
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">{tr("logout")}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

/**
 * Strictly 4 bottom navigation tabs for Workers: Home, My Work, Earnings, Profile.
 */
export function WorkerBottomNav() {
  const pathname = usePathname();
  const { tr } = useLanguage();

  const current = pathname.startsWith("/worker/earnings") ? "earnings"
    : pathname.startsWith("/worker/profile") ? "profile"
    : pathname.startsWith("/worker/my-work") || pathname.startsWith("/worker/jobs") ? "work"
    : "home";

  return <BottomNavigation label={tr("brand")} current={current} links={{
    home: { href: "/worker", label: tr("navHome") },
    work: { href: "/worker/my-work", label: tr("navMyWork") },
    earnings: { href: "/worker/earnings", label: tr("navEarnings") },
    profile: { href: "/worker/profile", label: tr("navProfile") },
  }} />;
}