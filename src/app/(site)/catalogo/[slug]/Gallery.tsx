"use client";

import { useState } from "react";
import { PhotoPlaceholder } from "@/components/site/blocks";

type Foto = { big: string; thumb: string };

/** Foto caricate dal magazzino; senza foto il segnaposto del prototipo. */
export function Gallery({ nome, foto }: { nome: string; foto: Foto[] }) {
  const [shot, setShot] = useState(0);
  if (foto.length === 0) {
    return <PhotoPlaceholder label="[Foto articolo]" className="h-[320px] border-t-[3px] border-gold p-5 md:h-[480px]" />;
  }
  const cur = foto[Math.min(shot, foto.length - 1)];
  return (
    <div className="flex flex-col gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- foto già ridimensionate da /media */}
      <img src={cur.big} alt={nome} className="block h-[320px] w-full border-t-[3px] border-gold bg-white object-contain md:h-[480px]" />
      {foto.length > 1 && (
        <div className="flex gap-3">
          {foto.map((f, i) => (
            <button
              key={f.big}
              type="button"
              aria-label={`Foto ${i + 1} di ${foto.length}`}
              aria-pressed={i === shot}
              onClick={() => setShot(i)}
              className={`h-[84px] min-w-0 flex-1 cursor-pointer border-2 bg-white p-0 ${i === shot ? "border-gold" : "border-transparent"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- miniature */}
              <img src={f.thumb} alt="" className="block h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
