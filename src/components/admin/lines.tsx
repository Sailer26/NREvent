"use client";

import { useState } from "react";
import type { ActionResult } from "@/lib/admin/result";
import { formatCHF, formatRate, lineAmount, lineDiscount, parseCHF, parseRate, type Totals } from "@/lib/money";
import { useRun } from "./ui";

// Voci, sconti e totali condivisi da preventivi e fatture.

export type LineDTO = { descrizione: string; quantita: number; giorni: number; prezzoUnit: number; forfait: boolean; scontoBp: number; kit?: boolean };
export type LinePatch = Partial<Pick<LineDTO, "quantita" | "giorni" | "prezzoUnit" | "forfait" | "scontoBp">>;

const blurOnEnter = (e: React.KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && e.currentTarget.blur();

export function LinesHeader() {
  return (
    <div className="flex gap-2 border-b border-line py-2 text-[11px] font-semibold tracking-[0.1em] text-muted uppercase">
      <span className="flex-[3]">Voce</span>
      <span className="flex-[1.6] text-right">Calcolo</span>
      <span className="flex-[1.3] text-right">Importo</span>
    </div>
  );
}

export function LineRow({
  line: r,
  editable,
  short,
  update,
  remove,
  handle,
}: {
  line: LineDTO;
  editable: boolean;
  short?: boolean;
  /** Maniglia per trascinare la voce (vedi SortableList). */
  handle?: React.ReactNode;
  update: (patch: LinePatch) => Promise<ActionResult>;
  remove: () => Promise<ActionResult>;
}) {
  const { run, pending } = useRun();
  // Campi non controllati: la `key` col valore salvato li riallinea dopo ogni salvataggio.
  const savePrice = (input: HTMLInputElement) => {
    const c = parseCHF(input.value);
    if (c === null) input.value = formatCHF(r.prezzoUnit, false);
    else if (c !== r.prezzoUnit) run(() => update({ prezzoUnit: c }));
  };
  const saveDays = (input: HTMLInputElement) => {
    const n = Math.floor(Number(input.value));
    if (!n || n < 1) input.value = String(r.giorni);
    else if (n !== r.giorni) run(() => update({ giorni: n }));
  };
  const saveDiscount = (input: HTMLInputElement) => {
    const bp = input.value.trim() === "" ? 0 : parseRate(input.value);
    if (bp === null) input.value = r.scontoBp ? formatRate(r.scontoBp).replace("%", "") : "";
    else if (bp !== r.scontoBp) run(() => update({ scontoBp: bp }));
  };
  const calc = `${r.quantita} × ${r.forfait ? "" : `${r.giorni} gg × `}${formatCHF(r.prezzoUnit, false)}${r.forfait ? " fisso" : ""}`;

  return (
    <div className="flex flex-col gap-2 border-b border-[#EFEBDD] py-2.5 text-sm">
      <div className="flex items-start gap-2">
        {handle && <span className="-my-1.5 flex-none">{handle}</span>}
        <span className="flex min-w-0 flex-[3] flex-col gap-1">
          <span>{r.descrizione}{r.kit && <span className="text-muted"> (kit)</span>}</span>
          {short && <span className="self-start rounded-[2px] bg-err-bg px-2 py-0.5 text-xs font-semibold text-err">Pezzi insufficienti nelle date</span>}
        </span>
        <span className="flex flex-[1.6] flex-col text-right text-muted">
          <span>{calc}</span>
          {r.scontoBp > 0 && <span className="text-xs">sconto {formatRate(r.scontoBp)} (−{formatCHF(lineDiscount(r), false)})</span>}
        </span>
        <span className="flex-[1.3] text-right">{formatCHF(lineAmount(r))}</span>
      </div>
      {editable && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-label={`Diminuisci quantità di ${r.descrizione}`} disabled={pending || r.quantita <= 1} className="icon-btn" onClick={() => run(() => update({ quantita: r.quantita - 1 }))}>−</button>
          <button type="button" aria-label={`Aumenta quantità di ${r.descrizione}`} disabled={pending} className="icon-btn" onClick={() => run(() => update({ quantita: r.quantita + 1 }))}>+</button>
          <label className="flex items-center gap-1.5 text-xs text-muted">
            Prezzo
            <select value={r.forfait ? "fisso" : "giorno"} disabled={pending} onChange={(e) => run(() => update({ forfait: e.target.value === "fisso" }))} className="field h-11 w-auto text-sm">
              <option value="giorno">al giorno</option>
              <option value="fisso">fisso</option>
            </select>
          </label>
          {!r.forfait && (
            <label className="flex items-center gap-1.5 text-xs text-muted">
              Giorni
              <input key={r.giorni} defaultValue={r.giorni} inputMode="numeric" onBlur={(e) => saveDays(e.currentTarget)} onKeyDown={blurOnEnter} className="field h-11 w-16 text-sm" />
            </label>
          )}
          <label className="flex items-center gap-1.5 text-xs text-muted">
            CHF
            <input key={r.prezzoUnit} defaultValue={formatCHF(r.prezzoUnit, false)} inputMode="decimal" onBlur={(e) => savePrice(e.currentTarget)} onKeyDown={blurOnEnter} className="field h-11 w-24 text-sm" />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-muted">
            Sconto %
            <input key={r.scontoBp} defaultValue={r.scontoBp ? formatRate(r.scontoBp).replace("%", "") : ""} placeholder="0" inputMode="decimal" onBlur={(e) => saveDiscount(e.currentTarget)} onKeyDown={blurOnEnter} className="field h-11 w-16 text-sm" />
          </label>
          <button type="button" aria-label={`Rimuovi ${r.descrizione}`} disabled={pending} className="icon-btn ml-auto text-err" onClick={() => run(remove)}>×</button>
        </div>
      )}
    </div>
  );
}

/** Voce libera: descrizione, prezzo, al giorno o fisso. */
export function FreeLineFields({ id, onAdd, pending }: { id: string; pending: boolean; onAdd: (v: { descrizione: string; prezzoUnit: number; forfait: boolean }) => Promise<boolean> | boolean }) {
  const [desc, setDesc] = useState("");
  const [price, setPrice] = useState("");
  const [forfait, setForfait] = useState(false);
  const add = async () => {
    const c = parseCHF(price || "0");
    if (c === null || !desc.trim()) return;
    if (await onAdd({ descrizione: desc, prezzoUnit: c, forfait })) {
      setDesc("");
      setPrice("");
    }
  };
  const invalid = !desc.trim() || parseCHF(price || "0") === null;
  return (
    <>
      <label className="sr-only" htmlFor={`desc-${id}`}>Descrizione</label>
      <input id={`desc-${id}`} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Es. Tecnico in sala" className="field h-11 min-w-0 flex-[2_1_160px] text-sm" />
      <label className="sr-only" htmlFor={`price-${id}`}>Prezzo in CHF</label>
      <input id={`price-${id}`} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="CHF" inputMode="decimal" className="field h-11 w-24 text-sm" />
      <label className="sr-only" htmlFor={`forfait-${id}`}>Tipo di prezzo</label>
      <select id={`forfait-${id}`} value={forfait ? "fisso" : "giorno"} onChange={(e) => setForfait(e.target.value === "fisso")} className="field h-11 w-auto text-sm">
        <option value="giorno">al giorno</option>
        <option value="fisso">fisso</option>
      </select>
      <button type="button" disabled={pending || invalid} className="btn-a-dark" onClick={add}>Aggiungi</button>
    </>
  );
}

/** Sconto sul documento: nessuno, in % o in CHF. */
export function DiscountEditor({ id, scontoBp, scontoFisso, save }: { id: string; scontoBp: number; scontoFisso: number; save: (v: { scontoBp: number; scontoFisso: number }) => Promise<ActionResult> }) {
  const { run, pending } = useRun();
  const [tipo, setTipo] = useState<"no" | "pct" | "chf">(scontoBp ? "pct" : scontoFisso ? "chf" : "no");
  const [value, setValue] = useState(scontoBp ? formatRate(scontoBp).replace("%", "") : scontoFisso ? formatCHF(scontoFisso, false) : "");
  const apply = () => {
    if (tipo === "no") return run(() => save({ scontoBp: 0, scontoFisso: 0 }), () => setValue(""));
    const n = tipo === "pct" ? parseRate(value) : parseCHF(value);
    if (n === null) return run(async () => ({ ok: false, message: tipo === "pct" ? "Percentuale non valida (0–100)." : "Importo non valido." }));
    run(() => save(tipo === "pct" ? { scontoBp: n, scontoFisso: 0 } : { scontoBp: 0, scontoFisso: n }));
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <label htmlFor={`sconto-${id}`} className="text-muted">Sconto sul totale</label>
      <select id={`sconto-${id}`} value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)} className="field h-11 w-auto text-sm">
        <option value="no">nessuno</option>
        <option value="pct">in %</option>
        <option value="chf">in CHF</option>
      </select>
      {tipo !== "no" && (
        <>
          <label className="sr-only" htmlFor={`sconto-v-${id}`}>{tipo === "pct" ? "Percentuale di sconto" : "Sconto in CHF"}</label>
          <input id={`sconto-v-${id}`} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === "Enter" && apply()} placeholder={tipo === "pct" ? "10" : "100.00"} inputMode="decimal" className="field h-11 w-24 text-sm" />
        </>
      )}
      <button type="button" disabled={pending} className="btn-a-light" onClick={apply}>Applica</button>
    </div>
  );
}

export function TotalsBox({ t, ivaBp, scontoBp, note }: { t: Totals; ivaBp: number; scontoBp: number; note?: string }) {
  const row = (label: string, value: string) => (
    <div className="flex justify-between"><span className="text-muted">{label}</span><span>{value}</span></div>
  );
  return (
    <div className="flex flex-col gap-2 text-sm">
      {t.sconto > 0 && (
        <>
          {row("Subtotale", formatCHF(t.subtotale))}
          {row(`Sconto${scontoBp ? ` ${formatRate(scontoBp)}` : ""}`, `−${formatCHF(t.sconto)}`)}
        </>
      )}
      {row("Imponibile", formatCHF(t.imponibile))}
      {ivaBp > 0 ? row(`IVA ${formatRate(ivaBp)}`, formatCHF(t.iva)) : row("Senza IVA", "—")}
      {note && <span className="text-xs text-muted">{note}</span>}
      {t.arrotondamento > 0 && row("Arrotondamento", formatCHF(t.arrotondamento))}
      <div className="flex justify-between border-t border-line pt-2.5 font-display text-lg font-bold"><span>Totale</span><span>{formatCHF(t.totale)}</span></div>
    </div>
  );
}
