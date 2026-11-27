import { APPROVED_CATEGORIES, getCategoryLabel } from "@/config/categories";
import type { SkillCategory } from "@/types/domain";
import { AvailabilityToggle } from "./availability";
import type { AvailabilityProps } from "./availability";
import { EarningsCard, JobCard, MetricCard, ProfessionCard, WorkerProfileCard } from "./cards";
import type { JobCardProps, WorkerProfileCardProps } from "./cards";
import { BottomNavigation, LocationHeader } from "./navigation";
import type { NavigationProps } from "./navigation";
import { ActionLink, EmptyState, LoadingState, StatusIndicator, surface } from "./primitives";
import type { StatusProps } from "./primitives";

type Collection<T> =
  | { loading: string; items?: never; empty?: never }
  | { items: readonly T[]; empty: { title: string; description?: string }; loading?: never };

type DashboardProps = {
  location: string;
  locationLabel: string;
  navigation: NavigationProps;
};

const layout = "mx-auto grid w-full gap-6 px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:pb-8 sm:pt-8";
const heading = "mb-3 text-lg font-bold";

export function WorkerDashboard({ location, locationLabel, navigation, availability, earnings, availableJobs, nearbyHeading, nearby }: DashboardProps & {
  availability: AvailabilityProps;
  earnings: { label: string; amount: string };
  availableJobs: { label: string; value: string };
  nearbyHeading: string;
  nearby: Collection<JobCardProps & { id: string }>;
}) {
  return <>
    <main className={`${layout} max-w-2xl`}>
      <LocationHeader label={locationLabel} location={location} />
      <AvailabilityToggle {...availability} />
      <dl className="grid grid-cols-2 gap-3">
        <EarningsCard {...earnings} />
        <MetricCard {...availableJobs} />
      </dl>
      <section>
        <h2 className={heading}>{nearbyHeading}</h2>
        {nearby.items ? (
          nearby.items.length ? <ul className="grid gap-3">{nearby.items.map(({ id, ...job }) =>
            <li key={id}><JobCard {...job} /></li>
          )}</ul> : <EmptyState {...nearby.empty} />
        ) : <LoadingState label={nearby.loading} />}
      </section>
    </main>
    <BottomNavigation {...navigation} />
  </>;
}

type Requirement = { id: string; title: string; status?: StatusProps; href: string; actionLabel: string; actionAccessibleLabel: string };

export function EmployerDashboard({ location, locationLabel, navigation, language, professionHeading, professionLinks, postWork, requirements, confirmedWorkers }: DashboardProps & {
  language: "en" | "hi";
  professionHeading: string;
  professionLinks: Readonly<Record<SkillCategory, string>>;
  postWork: { href: string; label: string };
  requirements: Collection<Requirement> & { heading: string };
  confirmedWorkers: Collection<WorkerProfileCardProps & { id: string }> & { heading: string };
}) {
  return <>
    <main className={`${layout} max-w-5xl`}>
      <div className="grid gap-4 sm:flex sm:items-center sm:justify-between">
        <LocationHeader label={locationLabel} location={location} />
        <ActionLink {...postWork} />
      </div>
      <section>
        <h2 className={heading}>{professionHeading}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {APPROVED_CATEGORIES.map(({ slug }) => <li key={slug} className="min-w-0">
            <ProfessionCard category={slug} name={getCategoryLabel(slug, language)} href={professionLinks[slug]} />
          </li>)}
        </ul>
      </section>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="min-w-0">
          <h2 className={heading}>{requirements.heading}</h2>
          {requirements.items ? (
            requirements.items.length ? <ul className="grid gap-3">{requirements.items.map((job) =>
              <li key={job.id} className={`${surface} grid justify-items-start gap-3`}>
                <h3 className="break-words font-semibold">{job.title}</h3>
                {job.status && <StatusIndicator {...job.status} />}
                <ActionLink href={job.href} label={job.actionLabel} accessibleLabel={job.actionAccessibleLabel} variant="secondary" />
              </li>
            )}</ul> : <EmptyState {...requirements.empty} />
          ) : <LoadingState label={requirements.loading} />}
        </section>
        <section className="min-w-0">
          <h2 className={heading}>{confirmedWorkers.heading}</h2>
          {confirmedWorkers.items ? (
            confirmedWorkers.items.length ? <ul className="grid gap-3">{confirmedWorkers.items.map(({ id, ...worker }) =>
              <li key={id}><WorkerProfileCard {...worker} /></li>
            )}</ul> : <EmptyState {...confirmedWorkers.empty} />
          ) : <LoadingState label={confirmedWorkers.loading} />}
        </section>
      </div>
    </main>
    <BottomNavigation {...navigation} />
  </>;
}
