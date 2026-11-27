"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Plus, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState, LoadingState } from "@/components/worknow-ui/primitives";
import { usePresentationMode } from "@/components/worknow-ui/presentation";
import { APPROVED_CATEGORIES } from "@/config/categories";
import { useLanguage } from "@/hooks/useLanguage";
import { employerApi, type EmployerDashboardResponse } from "@/services/api";

const shortNames = { general_helper: "Helper", loading_unloading: "Loading Worker" };
const action = "inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl px-3 text-sm font-semibold text-[#126930] hover:bg-[#EAF6EC]";

export default function EmployerHomePage() {
  const { lang, tr } = useLanguage();
  const hi = lang === "hi";
  const router = useRouter();
  const mode = usePresentationMode();
  const [data, setData] = useState<EmployerDashboardResponse>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError(undefined);
    employerApi.getDashboard().then((result) => {
      if (current) setData(result);
    }).catch((reason: unknown) => {
      if (!current) return;
      const message = reason instanceof Error ? reason.message : "";
      if (message.includes("Authentication")) {
        router.replace("/login?role=employer");
      } else if (message.includes("onboarding")) {
        router.replace("/onboarding/employer");
      } else {
        setError(message);
      }
    }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [attempt, router]);

  const location = data && [data.employerProfile.currentLocality, data.employerProfile.currentCity].filter(Boolean).join(", ");
  const dateFormat = new Intl.DateTimeFormat(hi ? "hi-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const timeFormat = new Intl.DateTimeFormat(hi ? "hi-IN" : "en-IN", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });

  function schedule(date: string, time: string) {
    const day = new Date(`${date}T00:00:00Z`);
    const start = new Date(`${date}T${time.slice(0, 5)}:00Z`);
    return Number.isNaN(start.getTime()) ? `${date} · ${time}` : `${dateFormat.format(day)} · ${timeFormat.format(start)}`;
  }

  return <div className="min-h-dvh bg-white">
    {mode === "demo" && <p className="border-b border-[#E5E7EB] bg-[#EAF6EC] px-4 py-1 text-center text-xs text-[#126930]">
      {hi ? "डेमो मोड" : "Demo mode"}
    </p>}
    <main className="mx-auto grid max-w-xl gap-7 px-4 pb-10 pt-5 sm:px-6 sm:pt-8">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{tr("findWorkersHeader")}</h1>
          {location && <p className="mt-1 flex items-center gap-1.5 text-sm text-[#64748B]">
            <MapPin aria-hidden="true" size={16} className="shrink-0 text-[#126930]" />{location}
          </p>}
        </div>
        <Link href="/employer/profile" aria-label={tr("navProfile")} className="grid size-11 shrink-0 place-items-center rounded-full border border-[#E5E7EB] text-[#126930] hover:bg-[#EAF6EC]">
          <UserRound aria-hidden="true" size={21} />
        </Link>
      </header>

      <div className="grid gap-2.5 rounded-xl bg-[#EAF6EC] p-4">
        <Link href="/employer/post-work" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#16803C] px-4 py-2 font-semibold text-white hover:bg-[#126930]">
          <Plus aria-hidden="true" size={20} />{tr("postWork")}
        </Link>
        <p className="text-center text-sm text-[#17211B]">
          {hi ? "आज कामगार चाहिए? कुछ चरणों में काम पोस्ट करें।" : "Need workers today? Post your requirement in a few steps."}
        </p>
      </div>

      <section aria-labelledby="employer-professions">
        <h2 id="employer-professions" className="mb-3 text-lg font-semibold">{hi ? "पेशा चुनें" : "Choose a profession"}</h2>
        <ul className="grid grid-cols-3 gap-2.5">
          {APPROVED_CATEGORIES.map(({ slug, nameEn, nameHi }) => <li key={slug} className="min-w-0">
            <Link href={`/employer/workers?skill=${slug}`} className="flex h-full min-h-20 flex-col items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] px-1.5 py-2 text-center text-sm font-medium leading-tight [overflow-wrap:anywhere] hover:border-[#16803C] hover:bg-[#EAF6EC]">
              <span aria-hidden="true" className="rounded-lg bg-[#EAF6EC] p-1.5 text-[#126930]"><CategoryIcon slug={slug} /></span>
              {hi ? nameHi : slug === "general_helper" || slug === "loading_unloading" ? shortNames[slug] : nameEn}
            </Link>
          </li>)}
        </ul>
      </section>

      <section aria-labelledby="employer-active">
        <h2 id="employer-active" className="mb-3 text-lg font-semibold">{hi ? "चालू काम" : "Active work"}</h2>
        {loading ? <LoadingState label={tr("loading")} /> : error !== undefined ? <div role="alert" className="rounded-xl border border-red-200 p-3 text-sm text-red-800">
          <p>{error || (hi ? "काम लोड नहीं हो सका।" : "Could not load active work.")}</p>
          <button type="button" onClick={() => setAttempt((value) => value + 1)} className={action}>{hi ? "फिर कोशिश करें" : "Try again"}</button>
        </div> : data && (data.activeJobs.length ? <ul className="divide-y divide-[#E5E7EB] overflow-hidden rounded-xl border border-[#E5E7EB]">
          {data.activeJobs.map((job) => <li key={job.id} className="grid gap-1 px-3.5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <h3 className="min-w-0 break-words font-semibold">{job.title}</h3>
              <StatusBadge status={job.status} />
            </div>
            <p className="text-sm text-[#64748B]">{schedule(job.startDate, job.startTime)}</p>
            <div className="flex flex-wrap items-center justify-between gap-x-1">
              <p className="py-1 text-sm text-[#64748B]">
                {hi ? `${job.workersRequired} चाहिए · ${job.confirmedWorkersCount} की पुष्टि`
                  : `${job.workersRequired} needed · ${job.confirmedWorkersCount} confirmed`}
              </p>
              <Link href={`/employer/jobs/${job.id}`} aria-label={`${hi ? "देखें" : "Manage"} · ${job.title}`} className={action}>
                {hi ? "देखें" : "Manage"}
              </Link>
            </div>
          </li>)}
        </ul> : <EmptyState title={hi ? "अभी कोई चालू काम नहीं है" : "No active work yet"} />)}
      </section>

      {!!data?.pastJobs.length && <section className="border-t border-[#E5E7EB] pt-2">
        <Link className={action} href="/employer/activity">{hi ? "पिछले काम देखें" : "View previous work"}</Link>
      </section>}
    </main>
  </div>;
}
