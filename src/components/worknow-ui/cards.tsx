import Link from "next/link";
import type { ReactNode } from "react";
import { Clock, MapPin, UserRound } from "lucide-react";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import type { SkillCategory } from "@/types/domain";
import { ActionLink, muted, StatusIndicator, surface } from "./primitives";
import type { StatusProps } from "./primitives";

export type JobCardProps = {
  title: string;
  category: SkillCategory;
  profession: string;
  area: string;
  wage: string;
  distance?: string;
  duration: string;
  href: string;
  actionLabel: string;
  actionAccessibleLabel: string;
  details?: ReactNode;
};

export function JobCard({ title, category, profession, area, wage, distance, duration, href, actionLabel, actionAccessibleLabel, details }: JobCardProps) {
  return <article className={`${surface} grid gap-4`}>
    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
      <div className="min-w-0">
        <p className={`flex items-center gap-2 ${muted}`}><span aria-hidden="true"><CategoryIcon slug={category} /></span>{profession}</p>
        <h3 className="mt-1 break-words text-lg font-semibold">{title}</h3>
      </div>
      <p className="text-xl font-bold tabular-nums text-[var(--accent-primary-hover)]">{wage}</p>
    </div>
    <ul className={`flex flex-wrap gap-x-4 gap-y-2 ${muted}`}>
      <li className="flex items-center gap-1.5"><MapPin aria-hidden="true" size={17} className="shrink-0" /><span>{area}{distance && ` · ${distance}`}</span></li>
      <li className="flex items-center gap-1.5"><Clock aria-hidden="true" size={17} className="shrink-0" />{duration}</li>
    </ul>
    {details}
    <ActionLink href={href} label={actionLabel} accessibleLabel={actionAccessibleLabel} variant="secondary" />
  </article>;
}

export function MetricCard({ label, value, highlighted = false }: { label: string; value: string; highlighted?: boolean }) {
  return <div className={`min-w-0 rounded-xl border border-[var(--border-default)] p-4 ${highlighted ? "bg-[var(--bg-accent-light)]" : "bg-[var(--bg-primary)]"}`}>
    <dt className={muted}>{label}</dt>
    <dd className="mt-1 break-words text-xl font-bold tabular-nums sm:text-2xl">{value}</dd>
  </div>;
}

export function EarningsCard({ label, amount }: { label: string; amount: string }) {
  return <MetricCard label={label} value={amount} highlighted />;
}

export function ProfessionCard({ category, name, href }: { category: SkillCategory; name: string; href: string }) {
  return <Link href={href} className={`${surface} flex min-h-24 flex-col items-start justify-center gap-2 text-sm font-semibold hover:bg-[var(--bg-accent-light)]`}>
    <span aria-hidden="true" className="rounded-lg bg-[var(--bg-accent-light)] p-2 text-[var(--accent-primary-hover)]"><CategoryIcon slug={category} /></span>
    <span className="break-words">{name}</span>
  </Link>;
}

export type WorkerProfileCardProps = {
  name: string;
  profession: string;
  area?: string;
  verification?: StatusProps;
  profile?: { href: string; label: string; accessibleLabel: string };
};

export function WorkerProfileCard({ name, profession, area, verification, profile }: WorkerProfileCardProps) {
  return <article className={`${surface} grid gap-3`}>
    <div className="flex items-start gap-3">
      <span className="shrink-0 rounded-xl bg-[var(--bg-accent-light)] p-2.5 text-[var(--accent-primary-hover)]"><UserRound aria-hidden="true" size={22} /></span>
      <div className="min-w-0 break-words">
        <h3 className="font-semibold">{name}</h3>
        <p className={muted}>{profession}</p>
        {area && <p className={muted}>{area}</p>}
      </div>
    </div>
    {verification && <div><StatusIndicator {...verification} /></div>}
    {profile && <ActionLink {...profile} variant="secondary" />}
  </article>;
}
