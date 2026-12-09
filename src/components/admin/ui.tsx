"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import type { ActionResult } from "@/lib/admin/result";
import { toneClass, type Tone } from "@/lib/admin/status";

export function PageHeader({ title, subtitle, children }: { title: string; subtitle: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 font-display text-[28px] font-bold tracking-[-0.01em] md:text-[32px]">{title}</h1>
        <span className="text-sm text-muted">{subtitle}</span>
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}

export function Chip({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={`inline-block rounded-[2px] px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${toneClass[tone]}`}>{children}</span>;
}

export function Tabs<T extends string>({ items, value, onChange, label }: { items: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {items.map((t) => {
        const on = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(t.value)}
            className={`min-h-11 cursor-pointer rounded-[2px] border px-[18px] text-sm font-semibold ${on ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink"}`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function Kpi({ label, value, tone = "gold", note, href }: { label: string; value: string; tone?: "gold" | "red" | "green"; note?: string; href?: string }) {
  const border = tone === "red" ? "border-t-err" : tone === "green" ? "border-t-[#2F5D2A]" : "border-t-gold";
  const inner = (
    <>
      <span className="text-[13px] text-muted">{label}</span>
      <span className={`font-display text-[28px] leading-none font-bold md:text-[32px] ${tone === "red" ? "text-err" : ""}`}>{value}</span>
      {note && <span className={`text-[13px] font-semibold ${tone === "red" ? "text-err" : "text-gold-dark"}`}>{note}</span>}
    </>
  );
  const cls = `flex min-w-0 flex-[1_1_200px] flex-col gap-2 border border-t-[3px] border-line ${border} bg-white p-[22px] text-ink no-underline`;
  return href ? <a href={href} className={cls}>{inner}</a> : <div className={cls}>{inner}</div>;
}

/* Avvisi (toast) dopo le azioni */

type Toast = { text: string; ok: boolean; id: number };
const ToastCtx = createContext<(t: { text: string; ok: boolean }) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((t: { text: string; ok: boolean }) => {
    clearTimeout(timer.current);
    setToast({ ...t, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), 4000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <ToastCtx value={show}>
      <div role="status" aria-live="polite" className="empty:hidden">
        {toast && (
          <div key={toast.id} className={`border-l-4 px-[18px] py-3.5 text-sm ${toast.ok ? "border-gold bg-ink text-white" : "border-err bg-err-bg text-[#5E1B12]"}`}>
            {toast.text}
          </div>
        )}
      </div>
      {children}
    </ToastCtx>
  );
}

/** Esegue una Server Action dentro una transizione e mostra il suo esito. */
export function useRun() {
  const show = useContext(ToastCtx);
  const [pending, start] = useTransition();
  const run = useCallback(
    <T,>(fn: () => Promise<ActionResult<T>>, onOk?: (r: ActionResult<T>) => void, onFail?: (r: ActionResult<T>) => void) =>
      start(async () => {
        try {
          const r = await fn();
          if (!r) return; // l'azione ha fatto un redirect
          if (r.message) show({ text: r.message, ok: r.ok });
          if (r.ok) onOk?.(r);
          else onFail?.(r);
        } catch (e) {
          // I redirect di Next (sessione scaduta) passano da qui: vanno rilanciati.
          if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw e;
          show({ text: "Operazione non riuscita. Riprova.", ok: false });
        }
      }),
    [show],
  );
  return { run, pending };
}

export function SearchBox({ id, label, placeholder, value, onChange }: { id: string; label: string; placeholder: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex min-w-[200px] flex-[0_1_280px] flex-col">
      <label htmlFor={id} className="sr-only">{label}</label>
      <input id={id} type="search" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="field h-11 text-sm" />
    </div>
  );
}

