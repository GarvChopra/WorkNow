"use client";

import { muted, surface } from "./primitives";

export type AvailabilityProps = {
  label: string;
  available: boolean;
  availableLabel: string;
  unavailableLabel: string;
  disabled?: boolean;
  onChange: (available: boolean) => void;
};

export function AvailabilityToggle({ label, available, availableLabel, unavailableLabel, disabled, onChange }: AvailabilityProps) {
  return <button type="button" role="switch" aria-label={label} aria-checked={available} disabled={disabled}
    onClick={() => onChange(!available)}
    className={`${surface} flex min-h-16 w-full items-center justify-between gap-3 text-start hover:border-[var(--accent-primary)] disabled:opacity-60`}>
    <span><span className="block font-semibold">{label}</span><span className={muted}>{available ? availableLabel : unavailableLabel}</span></span>
    <span aria-hidden="true" className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 ${available ? "justify-end bg-[var(--accent-primary)]" : "justify-start bg-slate-500"}`}>
      <span className="h-6 w-6 rounded-full bg-white" />
    </span>
  </button>;
}
