"use client";

import Link from "next/link";
import { useState } from "react";
import { CategoryArticleSelect, type PickCategory } from "@/components/admin/pickers";
import { Chip, PageHeader, ToastProvider, useRun } from "@/components/admin/ui";
import { formatCHF, parseCHF } from "@/lib/money";
import { addLine } from "../preventivi/actions";
import { createKit, deleteKit, duplicateKit, setKitItem, updateKit } from "./actions";

export type KitDTO = {
  id: string;
  nome: string;
  descrizione: string;
  prezzoKit: number | null;
  righe: { articoloId: string; nome: string; quantita: number; prezzo: number; liberi: number }[];
};
type Art = { id: string; nome: string; codice: string; prezzoGiorno: number; categoriaId: string };
type Opt = { id: string; label: string };

const sumOf = (k: KitDTO) => k.righe.reduce((s, r) => s + r.quantita * r.prezzo, 0);
const priceOf = (k: KitDTO) => k.prezzoKit ?? sumOf(k);
const complete = (k: KitDTO) => k.righe.length > 0 && k.righe.every((r) => r.liberi >= r.quantita);

export function KitsView(props: { kits: KitDTO[]; articoli: Art[]; categorie: PickCategory[]; preventivi: Opt[]; initialId?: string }) {
  return (
    <ToastProvider>
      <Kits {...props} />
    </ToastProvider>
  );
}

function Kits({ kits, articoli, categorie, preventivi, initialId }: { kits: KitDTO[]; articoli: Art[]; categorie: PickCategory[]; preventivi: Opt[]; initialId?: string }) {
  const { run, pending } = useRun();
  const [selectedId, setSelectedId] = useState(initialId ?? kits[0]?.id);
  const sel = kits.find((k) => k.id === selectedId) ?? kits[0];

  return (
    <>
      <PageHeader title="Kit di noleggio" subtitle="Pacchetti di attrezzature pronti da inserire nei preventivi">
        <button type="button" disabled={pending} className="btn-a-gold" onClick={() => run(createKit, (r) => r.data && setSelectedId(r.data.id))}>
          Nuovo kit
        </button>
      </PageHeader>

      <div className="flex flex-wrap items-start gap-6">
        <section className="flex min-w-0 flex-[2_1_300px] flex-col gap-3" aria-label="Elenco kit">
          {kits.length === 0 && <p className="panel m-0 p-5 text-sm text-muted">Nessun kit.</p>}
          {kits.map((k) => {
            const on = k.id === sel?.id;
            const ok = complete(k);
            return (
              <button
                key={k.id}
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => setSelectedId(k.id)}
                className={`panel flex w-full cursor-pointer flex-col gap-2 border-l-[3px] p-5 text-left text-ink ${on ? "border-l-gold bg-paper" : "border-l-transparent bg-white"}`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="font-display text-base font-bold">{k.nome}</span>
                  <Chip tone={ok ? "green" : "yellow"}>{ok ? "Completo" : k.righe.length ? "Incompleto" : "Vuoto"}</Chip>
                </span>
                <span className="text-sm text-muted">
                  {k.righe.length} {k.righe.length === 1 ? "articolo" : "articoli"} · {formatCHF(priceOf(k))} al giorno
                </span>
              </button>
            );
          })}
        </section>
        {sel ? <KitDetail key={sel.id} k={sel} articoli={articoli} categorie={categorie} preventivi={preventivi} onSelect={setSelectedId} /> : null}
      </div>
    </>
  );
}

function KitDetail({ k, articoli, categorie, preventivi, onSelect }: { k: KitDTO; articoli: Art[]; categorie: PickCategory[]; preventivi: Opt[]; onSelect: (id: string) => void }) {
  const { run, pending } = useRun();
  const [v, setV] = useState({ nome: k.nome, descrizione: k.descrizione, prezzo: k.prezzoKit === null ? "" : formatCHF(k.prezzoKit, false) });
  const [add, setAdd] = useState("");
  const [quote, setQuote] = useState(preventivi[0]?.id ?? "");
  const sum = sumOf(k);
  const price = priceOf(k);
  const avail = articoli.filter((a) => !k.righe.some((r) => r.articoloId === a.id));
  const f = `kit-${k.id}`;

  return (
    <section className="panel flex min-w-0 flex-[3_1_460px] flex-col gap-5 border-t-[3px] border-t-gold p-5 md:p-7" aria-label={`Dettaglio ${k.nome}`}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const raw = v.prezzo.trim();
          const prezzoKit = raw ? parseCHF(raw) : null;
          if (raw && prezzoKit === null) return window.alert("Prezzo non valido (es. 450 oppure 450.50).");
          run(() => updateKit(k.id, { nome: v.nome, descrizione: v.descrizione, prezzoKit }));
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor={`${f}-nome`} className="label">Nome del kit</label>
          <input id={`${f}-nome`} required value={v.nome} onChange={(e) => setV({ ...v, nome: e.target.value })} className="field h-11 text-sm font-semibold" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${f}-desc`} className="label">Descrizione</label>
          <textarea id={`${f}-desc`} rows={2} value={v.descrizione} onChange={(e) => setV({ ...v, descrizione: e.target.value })} className="field h-auto py-2 text-sm" />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-[160px] flex-1 flex-col gap-1">
            <label htmlFor={`${f}-p`} className="label">Prezzo kit al giorno (CHF)</label>
            <input id={`${f}-p`} inputMode="decimal" value={v.prezzo} placeholder={`vuoto = ${formatCHF(sum, false)}`} onChange={(e) => setV({ ...v, prezzo: e.target.value })} className="field h-11 text-sm" />
          </div>
          <button type="submit" disabled={pending} className="btn-a-light">Salva</button>
        </div>
      </form>

      <div className="flex flex-col overflow-x-auto border-y border-line">
        <div className="flex min-w-[440px] gap-3 py-3 text-xs font-semibold tracking-[0.1em] text-muted uppercase">
          <span className="flex-[2.4]">Articolo</span>
          <span className="flex-[1.4] text-center">Qtà</span>
          <span className="flex-[1.2]">Magazzino</span>
          <span className="flex-[1.1] text-right">Al giorno</span>
          <span className="w-11" />
        </div>
        {k.righe.length === 0 && <p className="m-0 py-4 text-sm text-muted">Nessun articolo nel kit.</p>}
        {k.righe.map((r) => (
          <div key={r.articoloId} className="flex min-w-[440px] items-center gap-3 border-t border-[#EFEBDD] py-2 text-sm">
            <span className="min-w-0 flex-[2.4] truncate">{r.nome}</span>
            <span className="flex flex-[1.4] items-center justify-center gap-1">
              <button type="button" disabled={pending} className="icon-btn" aria-label={`Togli un ${r.nome}`} onClick={() => run(() => setKitItem(k.id, r.articoloId, r.quantita - 1))}>−</button>
              <span className="w-7 text-center font-semibold">{r.quantita}</span>
              <button type="button" disabled={pending} className="icon-btn" aria-label={`Aggiungi un ${r.nome}`} onClick={() => run(() => setKitItem(k.id, r.articoloId, r.quantita + 1))}>+</button>
            </span>
            <span className="flex-[1.2]">
              {r.liberi >= r.quantita ? <Chip tone="green">{r.liberi} in sede</Chip> : <Chip tone="red">solo {Math.max(0, r.liberi)}</Chip>}
            </span>
            <span className="flex-[1.1] text-right">{formatCHF(r.quantita * r.prezzo)}</span>
            <button type="button" disabled={pending} className="icon-btn w-11" aria-label={`Rimuovi ${r.nome} dal kit`} onClick={() => run(() => setKitItem(k.id, r.articoloId, 0))}>×</button>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-1">
        <span className="label">Aggiungi articolo al kit</span>
        <div className="flex flex-wrap gap-2">
          <CategoryArticleSelect id={`${f}-add`} categories={categorie} articles={avail.map((a) => ({ id: a.id, categoriaId: a.categoriaId, label: `${a.nome} (${a.codice})` }))} value={add} onChange={setAdd} />
          <button type="button" disabled={pending || !add} className="btn-a-dark" onClick={() => run(() => setKitItem(k.id, add, 1), () => setAdd(""))}>Aggiungi</button>
        </div>
      </div>

      <div className="flex flex-col gap-2 text-sm">
        <div className="flex justify-between"><span className="text-muted">Somma dei singoli articoli</span><span>{formatCHF(sum)}</span></div>
        <div className="flex justify-between"><span className="text-muted">Risparmio per il cliente</span><span className={sum > price ? "text-[#2F5D2A]" : ""}>{formatCHF(Math.max(0, sum - price))}</span></div>
        <div className="flex justify-between border-t border-line pt-2.5 font-display text-lg font-bold"><span>Prezzo kit al giorno</span><span>{formatCHF(price)}</span></div>
      </div>

      <div className="flex flex-wrap items-end gap-2 border-t border-line pt-4">
        {preventivi.length > 0 ? (
          <>
            <div className="flex min-w-[200px] flex-1 flex-col gap-1">
              <label htmlFor={`${f}-q`} className="label">Aggiungi a un preventivo</label>
              <select id={`${f}-q`} value={quote} onChange={(e) => setQuote(e.target.value)} className="field h-11 text-sm">
                {preventivi.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </div>
            <button type="button" disabled={pending || !quote || k.righe.length === 0} className="btn-a-gold" onClick={() => run(() => addLine(quote, { tipo: "kit", refId: k.id }))}>
              Aggiungi
            </button>
            <Link href={`/admin/preventivi?id=${quote}`} className="btn-a-light">Apri preventivo</Link>
          </>
        ) : (
          <span className="text-sm text-muted">Nessun preventivo modificabile a cui aggiungere il kit.</span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pending} className="btn-a-light flex-[1_1_120px]" onClick={() => run(() => duplicateKit(k.id), (r) => r.data && onSelect(r.data.id))}>Duplica</button>
        <button type="button" disabled={pending} className="btn-a-light flex-[1_1_120px] text-err" onClick={() => window.confirm(`Eliminare il kit ${k.nome}?`) && run(() => deleteKit(k.id))}>Elimina</button>
      </div>
    </section>
  );
}
