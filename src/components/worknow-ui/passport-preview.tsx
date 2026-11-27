"use client";

import { useEffect, useRef, useState } from "react";
import { FileBadge } from "lucide-react";
import { PassportCard } from "@/components/shared/PassportCard";
import { useLanguage } from "@/hooks/useLanguage";
import { passportApi } from "@/services/api";
import type { WorkPassportView } from "@/types/domain";
import { ActionLink, Button, LoadingState } from "./primitives";

export function PassportPreview({ workerId, name, onClose }: { workerId: string; name: string; onClose: () => void }) {
  const { lang, tr } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  const [passport, setPassport] = useState<WorkPassportView>();
  const [error, setError] = useState("");

  useEffect(() => {
    const element = ref.current;
    element?.showModal();
    let mounted = true;
    void passportApi.get(workerId).then((result) => {
      if (mounted) setPassport(result.passport);
    }).catch(() => {
      if (mounted) setError(lang === "hi" ? "वर्क पासपोर्ट लोड नहीं हो सका।" : "Could not load the Work Passport.");
    });
    return () => { mounted = false; element?.close(); };
  }, [workerId, lang]);

  return <dialog ref={ref} aria-labelledby="passport-preview-title"
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white p-4 text-[#17211B] backdrop:bg-black/40">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 id="passport-preview-title" className="flex items-center gap-2 text-base font-bold">
        <FileBadge size={20} aria-hidden="true" />{tr("workPassport")} · {name}
      </h2>
      <Button variant="secondary" onClick={onClose}>{lang === "hi" ? "बंद करें" : "Close"}</Button>
    </div>
    {error ? <p role="alert" className="mb-3 text-sm text-red-800">{error}</p>
      : passport ? <PassportCard passport={passport} /> : <LoadingState label={tr("loading")} />}
    <div className="mt-4"><ActionLink href={`/passport/${workerId}`} label={lang === "hi" ? "पूरा पासपोर्ट खोलें" : "Open full passport"} variant="secondary" /></div>
  </dialog>;
}
