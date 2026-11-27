import { useId } from "react";
import type { ButtonHTMLAttributes, InputHTMLAttributes } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck, Clock, Inbox, LoaderCircle } from "lucide-react";

export const surface = "min-w-0 rounded-xl border border-[var(--border-default)] bg-[var(--bg-primary)] p-4";
export const muted = "text-sm leading-relaxed text-[var(--text-secondary)]";

const action = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-2 text-center text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60";
const variants = {
  primary: "bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)]",
  secondary: "border border-[var(--border-default)] bg-white text-[var(--text-primary)] hover:bg-[var(--bg-accent-light)]",
};
type Variant = keyof typeof variants;

export function Button({ variant = "primary", type = "button", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button {...props} type={type} className={`${action} ${variants[variant]} ${className}`} />;
}

export function ActionLink({ href, label, accessibleLabel, variant = "primary" }: { href: string; label: string; accessibleLabel?: string; variant?: Variant }) {
  return <Link href={href} aria-label={accessibleLabel} className={`${action} ${variants[variant]}`}>{label}</Link>;
}

export function TextField({ label, hint, error, id, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const description = [props["aria-describedby"], error || hint ? messageId : null].filter(Boolean).join(" ");
  return (
    <div className={`grid min-w-0 gap-1.5 ${className}`}>
      <label htmlFor={inputId} className="text-sm font-semibold">{label}</label>
      <input {...props} id={inputId} aria-invalid={error ? true : props["aria-invalid"]} aria-describedby={description || undefined}
        className={`min-h-12 w-full rounded-xl border bg-white px-3 py-2 text-base ${error ? "border-red-700" : "border-[var(--border-default)]"}`} />
      {(error || hint) && <p id={messageId} className={error ? "text-sm text-red-800" : muted}>{error || hint}</p>}
    </div>
  );
}

const tones = {
  neutral: { style: "bg-slate-100 text-slate-700", Icon: null },
  positive: { style: "bg-[var(--bg-accent-light)] text-[var(--accent-primary-hover)]", Icon: CircleCheck },
  pending: { style: "bg-amber-100 text-amber-900", Icon: Clock },
  danger: { style: "bg-red-100 text-red-800", Icon: CircleAlert },
};

export type StatusProps = { label: string; tone?: keyof typeof tones };

export function StatusIndicator({ label, tone = "neutral" }: StatusProps) {
  const { style, Icon } = tones[tone];
  return <span className={`inline-flex max-w-full items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${style}`}>
    {Icon && <Icon aria-hidden="true" size={15} className="shrink-0" />}{label}
  </span>;
}

export function LoadingState({ label }: { label: string }) {
  return <div role="status" className={`${surface} flex items-center gap-3 ${muted}`}>
    <LoaderCircle aria-hidden="true" size={20} className="shrink-0 motion-safe:animate-spin" />{label}
  </div>;
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return <div className={`${surface} grid justify-items-start gap-2`}>
    <Inbox aria-hidden="true" size={22} className="text-[var(--accent-primary-hover)]" />
    <p className="font-semibold">{title}</p>
    {description && <p className={muted}>{description}</p>}
  </div>;
}
