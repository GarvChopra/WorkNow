"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import { Button } from "./primitives";

type Options<T extends string> = { title: string; min?: number; max: number; rating?: boolean; submit?: string; drawer?: boolean; description?: string; choice?: { label: string; options: readonly { value: T; label: string }[] } };
type Result<T extends string> = { text: string; rating: number; choice?: T };
type Request<T extends string> = { options: Options<T>; opener: HTMLElement | null; resolve: (result: Result<T> | null) => void };

export function useActionDialog<T extends string = never>() {
  const [request, setRequest] = useState<Request<T> | null>(null);
  const pending = useRef<Request<T> | null>(null);

  useEffect(() => () => { pending.current?.resolve(null); }, []);

  function ask(options: Options<T>) {
    if (pending.current) return Promise.resolve(null);
    return new Promise<Result<T> | null>((resolve) => {
      const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      pending.current = { options, opener, resolve };
      setRequest(pending.current);
    });
  }

  function finish(value: Result<T> | null) {
    const active = pending.current;
    pending.current = null;
    setRequest(null);
    active?.resolve(value);
    requestAnimationFrame(() => active?.opener?.focus());
  }

  return { ask, dialog: request && <ActionDialog options={request.options} onFinish={finish} /> };
}

function ActionDialog<T extends string>({ options, onFinish }: { options: Options<T>; onFinish: (result: Result<T> | null) => void }) {
  const { lang } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [rating, setRating] = useState(5);
  const [choice, setChoice] = useState(options.choice?.options[0]?.value);
  const [invalid, setInvalid] = useState(false);
  const min = options.min ?? 0;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (text.trim().length < min) {
      setInvalid(true);
      return;
    }
    onFinish({ text: text.trim(), rating, choice });
  }

  return <dialog ref={dialog} aria-labelledby="worknow-action-title"
    onCancel={(event) => { event.preventDefault(); onFinish(null); }}
    aria-describedby={options.description ? "worknow-action-description" : undefined}
    className={`fixed overflow-y-auto border border-[#E5E7EB] bg-white p-5 text-[#17211B] backdrop:bg-black/40 ${options.drawer
      ? "inset-x-0 bottom-0 m-0 max-h-[90dvh] w-full rounded-t-xl sm:inset-y-0 sm:right-0 sm:left-auto sm:h-dvh sm:max-h-none sm:max-w-md sm:rounded-none"
      : "inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md rounded-xl"}`}>
    <form noValidate onSubmit={submit} className="grid gap-4">
      <h2 id="worknow-action-title" className="text-lg font-bold">{options.title}</h2>
      {options.description && <p id="worknow-action-description" className="text-sm text-[#64748B]">{options.description}</p>}
      {options.choice && <label className="grid gap-1 text-sm font-semibold">
        {options.choice.label}
        <select value={choice} className="rounded-xl border border-[#E5E7EB] px-3"
          onChange={(event) => {
            const selected = options.choice?.options.find(({ value }) => value === event.target.value);
            if (selected) setChoice(selected.value);
          }}>
          {options.choice.options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>}
      {options.rating && <label className="grid gap-1 text-sm font-semibold">
        {lang === "hi" ? "रेटिंग" : "Rating"}
        <select value={rating} onChange={(event) => setRating(Number(event.target.value))}
          className="rounded-xl border border-[#E5E7EB] px-3">
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
        </select>
      </label>}
      <label className="grid gap-1 text-sm font-semibold">
        {min ? (lang === "hi" ? "विवरण" : "Details") : (lang === "hi" ? "टिप्पणी (वैकल्पिक)" : "Note (optional)")}
        <textarea autoFocus rows={4} maxLength={options.max} required={min > 0} value={text}
          aria-invalid={invalid} aria-describedby={invalid ? "worknow-action-error" : undefined}
          onChange={(event) => { setText(event.target.value); setInvalid(false); }}
          className="w-full resize-y rounded-xl border border-[#64748B] p-3 text-base font-normal" />
      </label>
      {invalid && <p role="alert" id="worknow-action-error" className="text-sm text-red-800">
        {lang === "hi" ? `कम से कम ${min} अक्षर लिखें।` : `Enter at least ${min} characters.`}
      </p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={() => onFinish(null)}>{lang === "hi" ? "वापस" : "Go back"}</Button>
        <Button type="submit">{options.submit ?? (lang === "hi" ? "जारी रखें" : "Continue")}</Button>
      </div>
    </form>
  </dialog>;
}
