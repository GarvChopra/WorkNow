"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { TopUtilityBar } from "@/components/shared/AppShell";
import { StatusBadge, VerificationBadge } from "@/components/shared/StatusBadge";
import { LoadingState, EmptyState, ActionLink, muted, surface } from "@/components/worknow-ui/primitives";
import { APPROVED_CATEGORIES, getCategoryLabel } from "@/config/categories";
import { useLanguage } from "@/hooks/useLanguage";
import { employerApi, type EmployerDashboardResponse } from "@/services/api";

type Workers = Awaited<ReturnType<typeof employerApi.discoverWorkers>>["workers"];

function EmployerScreen({ title, children }: { title: string; children: ReactNode }) {
  const { tr } = useLanguage();
  return <>
    <TopUtilityBar title={title} />
    <main className="mx-auto grid max-w-xl gap-4 px-4 py-5 sm:px-6">
      <Link href="/employer" className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-[#126930]">
        <ArrowLeft aria-hidden="true" size={16} />{tr("findWorkersHeader")}
      </Link>
      {children}
    </main>
  </>;
}

function useEmployerScreenData() {
  const [data, setData] = useState<EmployerDashboardResponse>();
  const [error, setError] = useState<string>();
  const { replace } = useRouter();
  useEffect(() => {
    let current = true;
    employerApi.getDashboard().then((result) => {
      if (current) setData(result);
    }).catch((reason: unknown) => {
      if (!current) return;
      const message = reason instanceof Error ? reason.message : "";
      if (message.includes("Authentication")) replace("/login?role=employer");
      else if (message.includes("onboarding")) replace("/onboarding/employer");
      else setError(message);
    });
    return () => { current = false; };
  }, [replace]);
  return { data, error };
}

export function EmployerWorkersScreen() {
  const { tr } = useLanguage();
  return <Suspense fallback={<LoadingState label={tr("loading")} />}><WorkersContent /></Suspense>;
}

function WorkersContent() {
  const { data, error: dashboardError } = useEmployerScreenData();
  const { lang, tr } = useLanguage();
  const hi = lang === "hi";
  const search = useSearchParams();
  const skill = APPROVED_CATEGORIES.find(({ slug }) => slug === search.get("skill"))?.slug;
  const city = data?.employerProfile.currentCity;
  const [result, setResult] = useState<{ city: string; skill: typeof skill; workers?: Workers; error?: string }>();

  useEffect(() => {
    if (!city) return;
    let current = true;
    employerApi.discoverWorkers({ city, skill, availableOnly: true }).then(({ workers }) => {
      if (current) setResult({ city, skill, workers });
    }).catch((reason: unknown) => {
      if (current) setResult({ city, skill, error: reason instanceof Error ? reason.message : "" });
    });
    return () => { current = false; };
  }, [city, skill]);

  const selection = result?.city === city && result?.skill === skill ? result : undefined;
  const error = dashboardError ?? selection?.error;
  const currency = new Intl.NumberFormat(hi ? "hi-IN" : "en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

  return <EmployerScreen title={skill ? getCategoryLabel(skill, lang) : tr("findWorkersHeader")}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">{hi ? "उपलब्ध कामगार" : "Available workers"}{city && ` · ${city}`}</h2>
      {skill && <ActionLink variant="secondary" href="/employer/workers" label={hi ? "सभी पेशे" : "All professions"} />}
    </div>
    {error !== undefined ? <p role="alert" className="rounded-xl border border-red-200 p-3 text-sm text-red-800">
      {error || (hi ? "कामगार लोड नहीं हो सके।" : "Could not load available workers.")}
    </p> : !selection?.workers ? <LoadingState label={tr("loading")} />
      : !selection.workers.length ? <EmptyState title={hi ? "अभी कोई कामगार उपलब्ध नहीं है" : "No workers available right now"} />
      : <ul className="grid gap-3">{selection.workers.map((worker) => <li key={worker.id} className={`${surface} grid gap-2`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">{worker.fullName}</h3>
          <VerificationBadge status={worker.verificationStatus} />
        </div>
        <p className={muted}>{getCategoryLabel(worker.primarySkill, lang)} · {worker.currentLocality} · {worker.yearsOfExperience} {hi ? "साल का अनुभव" : "years of experience"}</p>
        <p className={muted}>{currency.format(worker.expectedDailyWage)} / {hi ? "दिन" : "day"} · {worker.hasOwnTools ? (hi ? "अपने औज़ार" : "Own tools") : (hi ? "अपने औज़ार नहीं" : "No own tools")} · {worker.completedAssignments} {hi ? "काम पूरे" : "jobs completed"}</p>
        <div><ActionLink href={`/passport/${worker.id}`} label={tr("workPassport")} accessibleLabel={`${tr("workPassport")} · ${worker.fullName}`} variant="secondary" /></div>
      </li>)}</ul>}
  </EmployerScreen>;
}

export function EmployerActivityScreen() {
  const { data, error } = useEmployerScreenData();
  const { lang, tr } = useLanguage();
  const hi = lang === "hi";
  return <EmployerScreen title={hi ? "पिछले काम" : "Previous work"}>
    {error !== undefined ? <p role="alert" className="text-sm text-red-800">{error || tr("loading")}</p>
      : !data ? <LoadingState label={tr("loading")} />
      : !data.pastJobs.length ? <EmptyState title={hi ? "कोई पिछला काम नहीं है" : "No previous work"} />
      : <ul className="grid gap-2">{data.pastJobs.map((job) => <li key={job.id}>
        <Link href={`/employer/jobs/${job.id}`} className={`${surface} flex flex-wrap items-center justify-between gap-2 hover:bg-[#EAF6EC]`}>
          <span><strong className="block">{job.title}</strong><span className={muted}>{job.startDate} · {job.locality}</span></span>
          <StatusBadge status={job.status} />
        </Link>
      </li>)}</ul>}
  </EmployerScreen>;
}

export function EmployerProfileScreen() {
  const { data, error } = useEmployerScreenData();
  const { lang, tr } = useLanguage();
  return <EmployerScreen title={tr("navProfile")}>
    {error !== undefined ? <p role="alert" className="text-sm text-red-800">{error || tr("loading")}</p>
      : !data ? <LoadingState label={tr("loading")} />
      : <section className={`${surface} grid gap-2`}>
        <h2 className="text-lg font-semibold">{data.user.fullName}</h2>
        {data.employerProfile.businessName && <p>{data.employerProfile.businessName}</p>}
        <p className={muted}>{data.employerProfile.currentLocality}, {data.employerProfile.currentCity}</p>
        <div><VerificationBadge status={data.employerProfile.verificationStatus} /></div>
      </section>}
    <div><ActionLink href="/employer/workers" variant="secondary" label={lang === "hi" ? "सभी उपलब्ध कामगार" : "All available workers"} /></div>
  </EmployerScreen>;
}
