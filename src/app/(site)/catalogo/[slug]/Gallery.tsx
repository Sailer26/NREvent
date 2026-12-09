"use client";

import { useState } from "react";
import { PhotoPlaceholder } from "@/components/site/blocks";

// Le foto vere arriveranno dall'admin: per ora segnaposto come nel prototipo.
const views = ["Vista frontale", "Vista laterale", "Dettaglio connessioni", "In uso su palco"];

export function Gallery() {
  const [shot, setShot] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      <PhotoPlaceholder label={`[Foto] ${views[shot]}`} className="h-[320px] border-t-[3px] border-gold p-5 md:h-[480px]" />
      <div className="flex gap-3">
        {views.map((v, i) => (
          <button
            key={v}
            type="button"
            aria-label={v}
            aria-pressed={i === shot}
            onClick={() => setShot(i)}
            className={`placeholder-light h-[84px] min-w-0 flex-1 cursor-pointer border-2 p-0 ${i === shot ? "border-gold" : "border-transparent"}`}
          />
        ))}
      </div>
    </div>
  );
}
