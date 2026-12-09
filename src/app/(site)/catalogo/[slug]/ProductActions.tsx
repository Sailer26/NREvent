"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AvailabilityNote } from "@/components/site/AvailabilityNote";
import { cart } from "@/lib/cart";
import { checkAvailability } from "../actions";

export function ProductActions({ article }: { article: { id: string; nome: string; categoria: string } }) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  // Le date partono da quelle già scelte nel carrello, se ci sono.
  const [da, setDa] = useState("");
  const [a, setA] = useState("");
  const [liberi, setLiberi] = useState<number | null>(null);
  const dateErr = da && a && a < da ? "La data di fine precede quella di inizio" : "";

  useEffect(() => {
    const c = cart.get();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lettura una tantum dal localStorage
    if (c.da) setDa(c.da);
    if (c.a) setA(c.a);
  }, []);

  useEffect(() => {
    if (!da || dateErr) return;
    let alive = true;
    checkAvailability({ ids: [article.id], da, a: a || da }).then((r) => {
      if (alive) setLiberi(r?.[article.id]?.liberi ?? null);
    });
    return () => {
      alive = false;
    };
  }, [article.id, da, a, dateErr]);

  function add() {
    cart.add(article, qty);
    if (da && !dateErr) cart.setDates(da, a || undefined);
    router.push("/preventivo");
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-4">
        <div className="flex flex-col gap-1.5">
          <span id="qty-label" className="label">Quantità</span>
          <div className="flex items-center rounded-[2px] border border-line-strong bg-white" role="group" aria-labelledby="qty-label">
            <button type="button" aria-label="Diminuisci" onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-11 w-11 cursor-pointer border-0 bg-transparent text-xl">−</button>
            <span className="min-w-11 text-center font-semibold" aria-live="polite">{qty}</span>
            <button type="button" aria-label="Aumenta" onClick={() => setQty((q) => Math.min(999, q + 1))} className="h-11 w-11 cursor-pointer border-0 bg-transparent text-xl">+</button>
          </div>
        </div>
        <div className="flex flex-[1_1_140px] flex-col gap-1.5">
          <label htmlFor="d1" className="label">Dal</label>
          <input id="d1" type="date" value={da} onChange={(e) => { setDa(e.target.value); setLiberi(null); }} className="field h-11 text-sm" />
        </div>
        <div className="flex flex-[1_1_140px] flex-col gap-1.5">
          <label htmlFor="d2" className="label">Al</label>
          <input id="d2" type="date" value={a} min={da || undefined} onChange={(e) => { setA(e.target.value); setLiberi(null); }} aria-invalid={!!dateErr} className="field h-11 text-sm" />
        </div>
      </div>
      {dateErr && <span className="text-[13px] text-err">{dateErr}</span>}
      {da && !dateErr && liberi !== null && <AvailabilityNote liberi={liberi} richiesti={qty} />}
      <button type="button" onClick={add} className="btn-gold w-full cursor-pointer border-0">
        Aggiungi al preventivo
      </button>
      <span className="text-[13px] leading-normal text-muted">Prezzo e disponibilità vengono confermati nel preventivo.</span>
    </div>
  );
}
