"use client";

import Link from "next/link";
import { useState } from "react";
import type { Service } from "@/content/services";

export function ServiceList({ services }: { services: Service[] }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const openCount = services.filter((s) => open[s.id]).length;
  const allOpen = openCount === services.length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span className="text-sm text-muted" aria-live="polite">
          {openCount === 0 ? `${services.length} servizi` : `${openCount} di ${services.length} servizi aperti`}
        </span>
        <button
          type="button"
          className="btn-sm"
          onClick={() => setOpen(Object.fromEntries(services.map((s) => [s.id, !allOpen])))}
        >
          {allOpen ? "Chiudi tutti" : "Apri tutti"}
        </button>
      </div>
      <div className="flex flex-col">
        {services.map((s, i) => {
          const on = !!open[s.id];
          return (
            <div key={s.id} id={s.id} className="flex flex-col gap-6 border-b border-line py-9">
              <div className="flex flex-wrap items-start gap-x-16 gap-y-6">
                <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-3">
                  <span className="font-display text-[13px] font-bold tracking-[0.2em] text-gold-dark">{String(i + 1).padStart(2, "0")}</span>
                  <h2 className="m-0 font-display text-[28px] leading-[1.15] font-bold">{s.title}</h2>
                </div>
                <div className="flex min-w-0 flex-[2_1_480px] flex-col gap-4">
                  <p className="m-0 text-base leading-[1.7] text-muted">{s.text}</p>
                  <span className="text-sm">{s.tags}</span>
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-controls={`${s.id}-more`}
                    onClick={() => setOpen({ ...open, [s.id]: !on })}
                    className={`btn-sm self-start ${on ? "!bg-ink !text-white" : ""}`}
                  >
                    {on ? "Chiudi" : "Dettagli"}
                  </button>
                </div>
              </div>
              {on && (
                <div id={`${s.id}-more`} className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border border-l-4 border-line border-l-gold bg-white p-6">
                  <p className="m-0 flex-[1_1_360px] text-[15px] leading-[1.7] text-muted">{s.more}</p>
                  <Link href={s.href} className="inline-flex min-h-12 items-center rounded-[2px] bg-gold px-[22px] font-display text-[13px] font-bold tracking-[0.08em] text-ink uppercase no-underline">
                    {s.cta}
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
