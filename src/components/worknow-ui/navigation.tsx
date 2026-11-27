import Link from "next/link";
import { BriefcaseBusiness, House, MapPin, UserRound, Users, Wallet } from "lucide-react";
import { muted } from "./primitives";

const icons = { home: House, work: BriefcaseBusiness, earnings: Wallet, profile: UserRound, workers: Users };
type Destination = keyof typeof icons;
type NavLink = { href: string; label: string };
export type NavigationProps = {
  label: string;
  current: Destination;
  links: Record<"home" | "work" | "profile", NavLink> &
    ({ earnings: NavLink; workers?: never } | { workers: NavLink; earnings?: never });
};

export function BottomNavigation({ label, current, links }: NavigationProps) {
  const third = links.earnings ? "earnings" : "workers";
  const destinations = ["home", "work", third, "profile"] as const;
  return <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-10 border-t border-[var(--border-default)] bg-white pb-[env(safe-area-inset-bottom)]">
    <ul className="mx-auto grid max-w-lg grid-cols-4 gap-1 px-2 py-2">
      {destinations.map((destination) => {
        const link = links[destination];
        if (!link) return null;
        const Icon = icons[destination];
        const active = current === destination;
        return <li key={destination} className="min-w-0">
          <Link href={link.href} aria-current={active ? "page" : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-center text-xs font-semibold [overflow-wrap:anywhere] ${active ? "bg-[var(--bg-accent-light)] text-[var(--accent-primary-hover)]" : "text-[var(--text-secondary)] hover:bg-slate-50"}`}>
            <Icon aria-hidden="true" size={20} />{link.label}
          </Link>
        </li>;
      })}
    </ul>
  </nav>;
}

export function LocationHeader({ label, location }: { label: string; location: string }) {
  return <header className="flex items-center gap-3">
    <span className="shrink-0 rounded-xl bg-[var(--bg-accent-light)] p-2.5 text-[var(--accent-primary-hover)]"><MapPin aria-hidden="true" size={22} /></span>
    <div className="min-w-0"><p className={muted}>{label}</p><h1 className="break-words text-xl font-bold sm:text-2xl">{location}</h1></div>
  </header>;
}
