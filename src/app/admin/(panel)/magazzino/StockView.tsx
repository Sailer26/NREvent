"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { PageHeader, SearchBox, Tabs, ToastProvider, useRun } from "@/components/admin/ui";
import type { TipoMovimento } from "@/generated/prisma/enums";
import { formatCHF, parseCHF } from "@/lib/money";
import { createArticle, deleteArticle, moveImage, moveStock, removeImage, updateArticle } from "./actions";

export type StockItem = {
  id: string;
  codice: string;
  slug: string;
  nome: string;
  categoriaId: string;
  categoria: string; // nome
  descrizione: string;
  dettaglio: string;
  specifiche: string;
  prezzoGiorno: number;
  posizione: string;
  pubblico: boolean;
  immagini: string[];
  tot: number;
  out: number;
  rep: number;
  movimenti: { id: string; tipo: TipoMovimento; quantita: number; nota: string; utente: string; at: string }[];
};

export type StockCategory = { id: string; nome: string; slug: string };
// "TUTTI", "FUORI", "RIPARAZIONE" oppure l'id di una categoria.
type Filter = string;
const free = (i: StockItem) => Math.max(0, i.tot - i.out - i.rep);

const MOV_LABEL: Record<TipoMovimento, string> = {
  USCITA: "Uscita",
  RIENTRO: "Rientro",
  CARICO: "Carico",
  SCARICO: "Scarico",
  RIPARAZIONE: "In riparazione",
  RIPARATO: "Riparato",
  MODIFICA: "Scheda",
};

export function StockView(props: { items: StockItem[]; categories: StockCategory[]; initialId?: string }) {
  return (
    <ToastProvider>
      <Stock {...props} />
    </ToastProvider>
  );
}

function Stock({ items, categories, initialId }: { items: StockItem[]; categories: StockCategory[]; initialId?: string }) {
  const { run, pending } = useRun();
  const [filter, setFilter] = useState<Filter>("TUTTI");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState(initialId ?? items[0]?.id);
  const needle = q.trim().toLowerCase();
  const rows = items.filter((i) => {
    if (filter === "FUORI" && i.out === 0) return false;
    if (filter === "RIPARAZIONE" && i.rep === 0) return false;
    if (filter !== "TUTTI" && filter !== "FUORI" && filter !== "RIPARAZIONE" && i.categoriaId !== filter) return false;
    return !needle || `${i.nome} ${i.codice} ${i.posizione}`.toLowerCase().includes(needle);
  });
  const sel = items.find((i) => i.id === selectedId) ?? rows[0];
  const curCat = categories.find((c) => c.id === filter);
  const catQuery = curCat ? `?categoria=${curCat.slug}` : "";
  const catName = curCat ? ` (${curCat.nome})` : "";
  const tabs: { value: Filter; label: string }[] = [
    { value: "TUTTI", label: `Tutti (${items.length})` },
    ...categories.map((c) => ({ value: c.id, label: `${c.nome} (${items.filter((i) => i.categoriaId === c.id).length})` })),
    { value: "FUORI", label: `Fuori sede (${items.filter((i) => i.out > 0).length})` },
    { value: "RIPARAZIONE", label: `In riparazione (${items.filter((i) => i.rep > 0).length})` },
  ];

  return (
    <>
      <PageHeader title="Magazzino" subtitle="Attrezzature, disponibilità e movimenti">
        {/* Elenco per categoria: tutte, o solo quella della scheda aperta. */}
        <Link href="/admin/magazzino/categorie" className="btn-a-light">Categorie</Link>
        <a href={`/admin/pdf/magazzino${catQuery}`} target="_blank" rel="noopener" className="btn-a-light">Elenco PDF{catName}</a>
        <a href={`/admin/export/magazzino${catQuery}`} className="btn-a-light">Excel{catName}</a>
        <button type="button" disabled={pending} className="btn-a-gold" onClick={() => run(() => createArticle(curCat?.id), (r) => r.data && setSelectedId(r.data.id))}>
          Nuovo articolo
        </button>
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs label="Filtra per categoria" items={tabs} value={filter} onChange={setFilter} />
        <SearchBox id="cerca-art" label="Cerca articolo" placeholder="Cerca per nome, codice o posizione" value={q} onChange={setQ} />
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-muted" aria-hidden="true">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 bg-[#2F5D2A]" />Disponibili in sede</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 bg-gold" />Fuori sede</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 bg-[#8A2A1E]" />In riparazione</span>
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <section className="panel flex min-w-0 flex-[3_1_460px] flex-col overflow-x-auto" aria-label="Elenco articoli">
          <div className="flex min-w-[460px] gap-3 border-b border-line px-5 py-3.5 text-xs font-semibold tracking-[0.1em] text-muted uppercase">
            <span className="flex-[2.2]">Articolo</span>
            <span className="flex-[2]">Disponibilità</span>
            <span className="flex-[0.6] text-right">Totale</span>
          </div>
          {rows.length === 0 && <p className="m-0 px-5 py-6 text-sm text-muted">Nessun articolo.</p>}
          {rows.map((i) => {
            const on = i.id === sel?.id;
            const pct = (n: number) => (i.tot ? `${(n / i.tot) * 100}%` : "0%");
            return (
              <button
                key={i.id}
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => setSelectedId(i.id)}
                className={`flex w-full min-w-[460px] cursor-pointer items-center gap-3 border-0 border-b border-l-[3px] border-b-[#EFEBDD] px-5 py-4 text-left text-sm text-ink ${on ? "border-l-gold bg-paper" : "border-l-transparent bg-white"}`}
              >
                <span className="flex min-w-0 flex-[2.2] flex-col">
                  <span className="truncate font-semibold">{i.nome}</span>
                  <span className="text-xs text-muted">
                    {i.codice} · {i.categoria}
                    {!i.pubblico && " · non sul sito"}
                  </span>
                </span>
                <span className="flex flex-[2] flex-col gap-1.5">
                  <span className="flex h-2 w-full overflow-hidden bg-[#ECE9DF]">
                    <span className="bg-[#2F5D2A]" style={{ width: pct(free(i)) }} />
                    <span className="bg-gold" style={{ width: pct(i.out) }} />
                    <span className="bg-[#8A2A1E]" style={{ width: pct(i.rep) }} />
                  </span>
                  <span className="text-xs text-muted">
                    {free(i)} disponibili{i.out > 0 && ` · ${i.out} fuori`}{i.rep > 0 && ` · ${i.rep} in riparazione`}
                  </span>
                </span>
                <span className="flex-[0.6] text-right font-semibold">{i.tot}</span>
              </button>
            );
          })}
        </section>
        {sel ? <Detail key={sel.id} it={sel} categories={categories} /> : <section className="panel flex-[2_1_340px] p-7 text-sm text-muted">Nessun articolo.</section>}
      </div>
    </>
  );
}

function Detail({ it, categories }: { it: StockItem; categories: StockCategory[] }) {
  const { run, pending } = useRun();
  const [v, setV] = useState({
    nome: it.nome,
    categoriaId: it.categoriaId,
    descrizione: it.descrizione,
    dettaglio: it.dettaglio,
    specifiche: it.specifiche,
    prezzo: formatCHF(it.prezzoGiorno, false),
    posizione: it.posizione,
    pubblico: it.pubblico,
  });
  const [qty, setQty] = useState("1");
  const [nota, setNota] = useState("");
  const n = Math.max(1, Math.floor(Number(qty)) || 1);
  const move = (tipo: Exclude<TipoMovimento, "MODIFICA">, quantita = n) => run(() => moveStock(it.id, tipo, quantita, nota), () => setNota(""));
  const f = `art-${it.id}`;

  return (
    <section className="panel flex min-w-0 flex-[2_1_340px] flex-col gap-5 border-t-[3px] border-t-gold p-5 md:p-7" aria-label={`Dettaglio ${it.nome}`}>
      <div className="flex flex-col gap-1">
        <span className="font-display text-[22px] font-bold">{it.nome}</span>
        <span className="text-sm text-muted">
          {it.codice} · {it.categoria}
          {it.pubblico && (
            <>
              {" · "}
              <a href={`/catalogo/${it.slug}`} target="_blank" rel="noopener" className="text-gold-dark underline">vedi sul sito</a>
            </>
          )}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          [free(it), "Disponibili", "text-[#2F5D2A]"],
          [it.out, "Fuori sede", "text-gold-dark"],
          [it.rep, "Riparazione", "text-[#8A2A1E]"],
        ].map(([val, label, cls]) => (
          <div key={label} className="flex flex-col gap-0.5 bg-paper px-2 py-3">
            <span className={`font-display text-2xl font-bold ${cls}`}>{val}</span>
            <span className="text-xs text-muted">{label}</span>
          </div>
        ))}
      </div>

      <fieldset className="m-0 flex flex-col gap-3 border-0 border-y border-line p-0 py-4">
        <legend className="sr-only">Movimenti di magazzino</legend>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex w-24 flex-col gap-1">
            <label htmlFor={`${f}-q`} className="label">Quantità</label>
            <input id={`${f}-q`} type="number" min={1} inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} className="field h-11 text-sm" />
          </div>
          <div className="flex min-w-[160px] flex-1 flex-col gap-1">
            <label htmlFor={`${f}-n`} className="label">Nota (facoltativa)</label>
            <input id={`${f}-n`} value={nota} maxLength={200} onChange={(e) => setNota(e.target.value)} placeholder="es. evento Rossi, guasto alimentatore" className="field h-11 text-sm" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} className="btn-a-dark flex-[1_1_130px]" onClick={() => move("USCITA")}>Registra uscita</button>
          <button type="button" disabled={pending || it.out === 0} className="btn-a-light flex-[1_1_130px]" onClick={() => move("RIENTRO")}>Registra rientro</button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} className="btn-a-light flex-[1_1_100px]" onClick={() => move("CARICO")}>+ {n} {n === 1 ? "pezzo" : "pezzi"}</button>
          <button type="button" disabled={pending} className="btn-a-light flex-[1_1_100px]" onClick={() => move("SCARICO")}>− {n} {n === 1 ? "pezzo" : "pezzi"}</button>
          <button type="button" disabled={pending} className="btn-a-light flex-[1_1_100px]" onClick={() => move("RIPARAZIONE")}>{n} in riparazione</button>
          <button type="button" disabled={pending || it.rep === 0} className="btn-a-light flex-[1_1_100px]" onClick={() => move("RIPARATO")}>{n} {n === 1 ? "riparato" : "riparati"}</button>
        </div>
      </fieldset>

      <Photos it={it} />

      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const prezzoGiorno = parseCHF(v.prezzo);
          if (prezzoGiorno === null) return window.alert("Prezzo non valido (es. 85 oppure 85.50).");
          run(() => updateArticle(it.id, { nome: v.nome, categoriaId: v.categoriaId, descrizione: v.descrizione, dettaglio: v.dettaglio, specifiche: v.specifiche, prezzoGiorno, posizione: v.posizione, pubblico: v.pubblico }));
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor={`${f}-nome`} className="label">Nome articolo</label>
          <input id={`${f}-nome`} required value={v.nome} onChange={(e) => setV({ ...v, nome: e.target.value })} className="field h-11 text-sm" />
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="flex min-w-[140px] flex-1 flex-col gap-1">
            <label htmlFor={`${f}-cat`} className="label">Categoria</label>
            <select id={`${f}-cat`} value={v.categoriaId} onChange={(e) => setV({ ...v, categoriaId: e.target.value })} className="field h-11 text-sm">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
          <div className="flex min-w-[120px] flex-1 flex-col gap-1">
            <label htmlFor={`${f}-p`} className="label">Prezzo / giorno (CHF)</label>
            <input id={`${f}-p`} inputMode="decimal" value={v.prezzo} onChange={(e) => setV({ ...v, prezzo: e.target.value })} className="field h-11 text-sm" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${f}-pos`} className="label">Posizione</label>
          <input id={`${f}-pos`} value={v.posizione} onChange={(e) => setV({ ...v, posizione: e.target.value })} placeholder="Scaffale / zona magazzino" className="field h-11 text-sm" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${f}-d`} className="label">Descrizione breve (catalogo)</label>
          <input id={`${f}-d`} value={v.descrizione} maxLength={300} onChange={(e) => setV({ ...v, descrizione: e.target.value })} className="field h-11 text-sm" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${f}-det`} className="label">Descrizione completa</label>
          <textarea id={`${f}-det`} rows={3} value={v.dettaglio} onChange={(e) => setV({ ...v, dettaglio: e.target.value })} className="field h-auto py-2 text-sm" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${f}-sp`} className="label">Specifiche (una per riga, «Voce: valore»)</label>
          <textarea id={`${f}-sp`} rows={4} value={v.specifiche} onChange={(e) => setV({ ...v, specifiche: e.target.value })} placeholder={"Potenza: 1000 W\nPeso: 22 kg"} className="field h-auto py-2 text-sm" />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
          <input type="checkbox" checked={v.pubblico} onChange={(e) => setV({ ...v, pubblico: e.target.checked })} className="h-5 w-5 accent-[#C9A94A]" />
          Visibile nel catalogo del sito
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={pending} className="btn-a-gold flex-[1_1_160px]">Salva scheda</button>
          <button type="button" disabled={pending} className="btn-a-light flex-[0_1_140px] text-err" onClick={() => window.confirm(`Eliminare ${it.nome}?`) && run(() => deleteArticle(it.id))}>
            Elimina
          </button>
        </div>
      </form>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold tracking-[0.1em] text-muted uppercase">Ultimi movimenti</span>
        {it.movimenti.length === 0 && <span className="text-sm text-muted">Nessun movimento registrato.</span>}
        {it.movimenti.map((m) => (
          <div key={m.id} className="flex justify-between gap-3 border-b border-[#EFEBDD] pb-2 text-sm">
            <span className="min-w-0">
              <span className="font-semibold">{MOV_LABEL[m.tipo]}{m.quantita > 0 && ` · ${m.quantita}`}</span>
              {m.nota && <span className="text-muted"> — {m.nota}</span>}
            </span>
            <span className="shrink-0 text-xs text-muted">
              {new Date(m.at).toLocaleDateString("it-CH", { day: "2-digit", month: "2-digit", year: "2-digit" })} · {m.utente}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

const MAX_PHOTOS = 8;

/** Foto dell'articolo: la prima è quella del catalogo. */
function Photos({ it }: { it: StockItem }) {
  const router = useRouter();
  const { run, pending } = useRun();
  const input = useRef<HTMLInputElement>(null);
  const upload = (files: FileList | null) => {
    if (!files?.length) return;
    const fd = new FormData();
    for (const file of Array.from(files)) fd.append("file", file);
    run(
      async () => {
        const r = await fetch(`/admin/api/immagini/${it.id}`, { method: "POST", body: fd });
        return r.headers.get("content-type")?.includes("json") ? r.json() : { ok: false, message: `Caricamento non riuscito (${r.status}).` };
      },
      () => router.refresh(),
    );
    if (input.current) input.current.value = "";
  };
  const full = it.immagini.length >= MAX_PHOTOS;

  return (
    <div className="flex flex-col gap-3 border-b border-line pb-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold tracking-[0.1em] text-muted uppercase">Foto ({it.immagini.length}/{MAX_PHOTOS})</span>
        <label className={`btn-a-light ${full || pending ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
          {pending ? "Caricamento…" : "Aggiungi foto"}
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={full || pending} onChange={(e) => upload(e.currentTarget.files)} className="sr-only" />
        </label>
      </div>
      {it.immagini.length === 0 ? (
        <p className="m-0 text-sm text-muted">Nessuna foto: sul sito compare un riquadro segnaposto. JPG, PNG o WebP, anche dal telefono.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {it.immagini.map((name, i) => (
            <figure key={name} className="m-0 flex flex-col gap-1.5">
              <div className={`relative aspect-[4/3] overflow-hidden bg-paper ${i === 0 ? "outline-2 outline-gold" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- miniature già ridimensionate da /media */}
                <img src={`/media/${name.replace(/\.webp$/, "-t.webp")}`} alt={`${it.nome}, foto ${i + 1}`} className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute top-1.5 left-1.5 bg-gold px-1.5 py-0.5 text-[11px] font-semibold text-ink">Principale</span>}
              </div>
              <figcaption className="flex gap-1">
                <button type="button" aria-label={`Sposta prima la foto ${i + 1}`} disabled={pending || i === 0} className="icon-btn" onClick={() => run(() => moveImage(it.id, name, -1))}>←</button>
                <button type="button" aria-label={`Sposta dopo la foto ${i + 1}`} disabled={pending || i === it.immagini.length - 1} className="icon-btn" onClick={() => run(() => moveImage(it.id, name, 1))}>→</button>
                <button type="button" aria-label={`Elimina la foto ${i + 1}`} disabled={pending} className="icon-btn ml-auto text-err" onClick={() => window.confirm("Eliminare questa foto?") && run(() => removeImage(it.id, name))}>×</button>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
