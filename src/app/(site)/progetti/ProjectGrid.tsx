"use client";

import { useState } from "react";
import { PhotoPlaceholder } from "@/components/site/blocks";
import { projectKinds, projects } from "@/content/services";

export function ProjectGrid() {
  const [filter, setFilter] = useState<(typeof projectKinds)[number]>("Tutti");
  const shown = projects.filter((p) => filter === "Tutti" || p.kind === filter);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap gap-3" role="group" aria-label="Filtra per tipo">
        {projectKinds.map((k) => {
          const on = k === filter;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(k)}
              className={`min-h-11 cursor-pointer rounded-[2px] border px-[22px] text-sm font-semibold ${on ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink"}`}
            >
              {k}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-x-6 gap-y-10">
        {shown.map((p, i) => (
          <div key={`${filter}-${i}`} className="flex min-w-0 flex-col gap-3.5">
            <PhotoPlaceholder label="[Foto evento]" className="h-[260px]" />
            <span className="text-xs font-semibold tracking-[0.2em] text-gold-dark uppercase">{p.kind}</span>
            <span className="font-display text-xl leading-tight font-bold">{p.title}</span>
            <span className="text-sm text-muted">{p.services}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
