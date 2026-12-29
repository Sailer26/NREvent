"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ClientPicker } from "@/components/admin/clients";
import { DiscountEditor, FreeLineFields, LineRow, LinesHeader, TotalsBox } from "@/components/admin/lines";
import { CategoryArticleSelect, type PickCategory } from "@/components/admin/pickers";
import { SortableList } from "@/components/admin/sortable";
import { Chip, PageHeader, SearchBox, Tabs, ToastProvider, useRun } from "@/components/admin/ui";
import type { StatoPreventivo } from "@/generated/prisma/enums";
import type { Conflict } from "@/lib/admin/quotes";
import type { ClientDTO } from "@/lib/clients";
import { quoteStatus } from "@/lib/admin/status";
import { formatDay } from "@/lib/dates";
import { formatCHF, type Totals } from "@/lib/money";
import {
  addLine,
  convertToInvoice,
  createQuote,
  deleteQuote,
  duplicateQuote,
  quoteAvailability,
  removeLine,
  reorderLines,
  setQuoteClient,
  setQuoteDiscount,
  setQuoteStatus,
  updateLine,
  updateQuoteInfo,
} from "./actions";

export type QuoteLine = { id: string; descrizione: string; articoloId: string | null; kitId: string | null; quantita: number; giorni: number; prezzoUnit: number; forfait: boolean; scontoBp: number };
export type QuoteDTO = {
  id: string;
  codice: string;
  stato: StatoPreventivo;
  clienteId: string | null;
  nome: string;
  azienda: string;
  email: string;
  telefono: string;
  tipoEvento: string;
  luogo: string;
  persone: string;
  da: string;
  a: string;
  giorni: number;
  servizi: string[];
  note: string;
  createdAt: string;
  fattura: { id: string; codice: string } | null;
  righe: QuoteLine[];
  ivaBp: number;
  scontoBp: number;
  scontoFisso: number;
  totals: Totals;
};
type Articolo = { id: string; nome: string; codice: string; prezzoGiorno: number; categoriaId: string };
type Lists = { articoli: Articolo[]; kits: KitOpt[]; categorie: PickCategory[]; clienti: ClientDTO[] };
type KitOpt = { id: string; nome: string; prezzo: number; articoloIds: string[] };

type Filter = "TUTTI" | StatoPreventivo;
const STATI: StatoPreventivo[] = ["RICHIESTA", "BOZZA", "INVIATO", "ACCETTATO", "RIFIUTATO"];
const EDITABLE: StatoPreventivo[] = ["RICHIESTA", "BOZZA", "INVIATO"];

const clientLabel = (q: QuoteDTO) => q.azienda || q.nome || "[Cliente]";
const dateLabel = (q: QuoteDTO) => (q.da ? `${formatDay(q.da)}${q.a && q.a !== q.da ? ` → ${formatDay(q.a)}` : ""} · ${q.giorni} ${q.giorni === 1 ? "giorno" : "giorni"}` : "[Data da definire]");

export function QuotesView(props: { quotes: QuoteDTO[]; initialId?: string } & Lists) {
  return (
    <ToastProvider>
      <Quotes {...props} />
    </ToastProvider>
  );
}

function Quotes({ quotes, initialId, ...lists }: { quotes: QuoteDTO[]; initialId?: string } & Lists) {
  const router = useRouter();
  const { run, pending } = useRun();
  const [filter, setFilter] = useState<Filter>("TUTTI");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState(initialId ?? quotes[0]?.id);

  const term = q.toLowerCase().trim();
  const rows = quotes.filter(
    (x) => (filter === "TUTTI" || x.stato === filter) && (!term || `${x.codice} ${x.nome} ${x.azienda} ${x.tipoEvento} ${x.email}`.toLowerCase().includes(term)),
  );
  const sel = quotes.find((x) => x.id === selectedId) ?? rows[0];

  const tabs = [
    { value: "TUTTI" as Filter, label: `Tutti (${quotes.length})` },
    ...STATI.map((s) => ({ value: s as Filter, label: `${quoteStatus[s].label} (${quotes.filter((x) => x.stato === s).length})` })),
  ];

  return (
    <>
      <PageHeader title="Preventivi" subtitle="Richieste dal sito, preventivi e conversione in fattura">
        <button type="button" disabled={pending} className="btn-a-gold" onClick={() => run(createQuote, (r) => r.data && setSelectedId(r.data.id))}>
          Nuovo preventivo
        </button>
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs label="Filtra per stato" items={tabs} value={filter} onChange={setFilter} />
        <SearchBox id="q" label="Cerca preventivo" placeholder="Cerca cliente o numero" value={q} onChange={setQ} />
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <section className="panel flex min-w-0 flex-[3_1_460px] flex-col" aria-label="Elenco preventivi">
          <div className="flex gap-3 border-b border-line px-5 py-3.5 text-xs font-semibold tracking-[0.1em] text-muted uppercase">
            <span className="flex-[1.1]">Numero</span>
            <span className="flex-[2.2]">Cliente ed evento</span>
            <span className="flex-[1.2] text-right">Totale</span>
            <span className="flex-[1.1] text-right">Stato</span>
          </div>
          {rows.length === 0 && <p className="m-0 px-5 py-6 text-sm text-muted">Nessun preventivo.</p>}
          {rows.map((x) => {
            const on = x.id === sel?.id;
            return (
              <button
                key={x.id}
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => setSelectedId(x.id)}
                className={`flex w-full cursor-pointer items-center gap-3 border-0 border-b border-l-[3px] border-b-[#EFEBDD] px-5 py-4 text-left text-sm text-ink ${on ? "border-l-gold bg-paper" : "border-l-transparent bg-white"}`}
              >
                <span className="flex-[1.1] font-semibold">{x.codice}</span>
                <span className="flex min-w-0 flex-[2.2] flex-col gap-0.5">
                  <span className="truncate font-semibold">{clientLabel(x)}</span>
                  <span className="truncate text-[13px] text-muted">{x.tipoEvento}{x.da ? ` · ${formatDay(x.da)}` : ""}</span>
                </span>
                <span className="flex-[1.2] text-right">{formatCHF(x.totals.totale)}</span>
                <span className="flex-[1.1] text-right"><Chip tone={quoteStatus[x.stato].tone}>{quoteStatus[x.stato].label}</Chip></span>
              </button>
            );
          })}
        </section>

        {sel ? (
          <QuoteDetail
            key={sel.id}
            quote={sel}
            lists={lists}
            onSelect={setSelectedId}
            onInvoice={(id) => router.push(`/admin/fatture?id=${id}`)}
          />
        ) : (
          <section className="panel flex-[2_1_340px] p-7 text-sm text-muted">Nessun preventivo selezionato.</section>
        )}
      </div>
    </>
  );
}

function QuoteDetail({ quote: x, lists, onSelect, onInvoice }: { quote: QuoteDTO; lists: Lists; onSelect: (id: string) => void; onInvoice: (fatturaId: string) => void }) {
  const { kits } = lists;
  const { run, pending } = useRun();
  const [editInfo, setEditInfo] = useState(x.stato !== "RICHIESTA" && !x.nome);
  const [conflicts, setConflicts] = useState<Conflict[] | null>(null);
  const [avail, setAvail] = useState<Record<string, { richiesti: number; liberi: number }>>({});
  const editable = EDITABLE.includes(x.stato);
  const st = quoteStatus[x.stato];

  // Disponibilità delle voci nelle date del preventivo (ricalcolata quando cambiano voci o date).
  const availKey = `${x.da}|${x.a}|${x.righe.map((r) => `${r.articoloId ?? r.kitId}:${r.quantita}`).join(",")}`;
  useEffect(() => {
    if (!x.da) return;
    let alive = true;
    quoteAvailability(x.id).then((r) => alive && setAvail(r));
    return () => {
      alive = false;
    };
  }, [x.id, x.da, availKey]);

  const lineShort = (r: QuoteLine): boolean => {
    const ids = r.articoloId ? [r.articoloId] : r.kitId ? (kits.find((k) => k.id === r.kitId)?.articoloIds ?? []) : [];
    return ids.some((id) => avail[id] && avail[id].richiesti > avail[id].liberi);
  };

  const status = (s: "BOZZA" | "INVIATO" | "ACCETTATO" | "RIFIUTATO", force = false) =>
    run(
      () => setQuoteStatus(x.id, s, { force }),
      () => setConflicts(null),
      (r) => r.data?.conflicts && setConflicts(r.data.conflicts),
    );

  return (
    <section className="panel flex min-w-0 flex-[2_1_380px] flex-col gap-5 border-t-[3px] border-t-gold p-5 md:p-7" aria-label={`Dettaglio ${x.codice}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-display text-[22px] font-bold">{x.codice}</span>
          <span className="text-sm text-muted">{clientLabel(x)} · {x.tipoEvento}</span>
          <span className="text-sm text-muted">{dateLabel(x)}</span>
          {x.luogo && <span className="text-sm text-muted">{x.luogo}</span>}
        </div>
        <Chip tone={st.tone}>{st.label}</Chip>
      </div>

      {x.fattura && (
        <button type="button" onClick={() => onInvoice(x.fattura!.id)} className="cursor-pointer self-start border-0 bg-transparent p-0 text-sm font-semibold text-gold-dark underline">
          Fatturato: {x.fattura.codice}
        </button>
      )}

      {editable && (
        <ClientPicker
          id={x.id}
          clients={lists.clienti}
          value={x.clienteId}
          // Senza cliente in anagrafica (es. richiesta dal sito) il nuovo cliente parte dai dati del preventivo.
          prefill={x.clienteId ? undefined : { nome: x.nome, azienda: x.azienda, email: x.email, telefono: x.telefono }}
          select={(clienteId) => setQuoteClient(x.id, clienteId)}
        />
      )}

      {editInfo && editable ? (
        // La key riallinea i campi quando la scelta del cliente cambia i dati.
        <InfoForm key={`${x.nome}|${x.azienda}|${x.email}|${x.telefono}`} quote={x} onDone={() => setEditInfo(false)} />
      ) : (
        <div className="flex flex-col gap-2 border-y border-line py-3 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <span>
              {x.nome || "[Nome cliente]"}
              {x.email && <> · <a href={`mailto:${x.email}`} className="text-ink">{x.email}</a></>}
              {x.telefono && <> · {x.telefono}</>}
            </span>
            {editable && (
              <button type="button" onClick={() => setEditInfo(true)} className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-gold-dark">Modifica dati</button>
            )}
          </div>
          {x.persone && <span className="text-muted">Persone attese: {x.persone}</span>}
          {x.servizi.length > 0 && <span className="text-muted">Servizi richiesti: {x.servizi.join(", ")}</span>}
          {x.note && <p className="m-0 whitespace-pre-line text-muted">{x.note}</p>}
        </div>
      )}

      <div className="flex flex-col">
        <LinesHeader />
        {x.righe.length === 0 && <p className="m-0 py-3 text-sm text-muted">Nessuna voce.</p>}
        <SortableList
          items={x.righe}
          getId={(r) => r.id}
          disabled={!editable || x.righe.length < 2}
          onReorder={(ids) => run(() => reorderLines(x.id, ids))}
          render={(r, handle) => (
            <LineRow
              line={{ ...r, kit: !!r.kitId }}
              editable={editable}
              short={lineShort(r)}
              handle={handle}
              update={(patch) => updateLine(r.id, patch)}
              remove={() => removeLine(r.id)}
            />
          )}
        />
        {editable && <AddLine quoteId={x.id} lists={lists} />}
      </div>

      {editable && <DiscountEditor key={`${x.scontoBp}-${x.scontoFisso}`} id={x.id} scontoBp={x.scontoBp} scontoFisso={x.scontoFisso} save={(v) => setQuoteDiscount(x.id, v)} />}
      <TotalsBox t={x.totals} ivaBp={x.ivaBp} scontoBp={x.scontoBp} />

      {conflicts && (
        <div role="alert" className="flex flex-col gap-2 border-l-4 border-err bg-err-bg p-4 text-sm text-[#5E1B12]">
          <strong>Materiale insufficiente nelle date dell&apos;evento:</strong>
          <ul className="m-0 pl-5">
            {conflicts.map((c) => (
              <li key={c.articoloId}>{c.nome}: servono {c.richiesti}, liberi {c.liberi}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={pending} className="btn-a-ko" onClick={() => status("ACCETTATO", true)}>Accetta comunque</button>
            <button type="button" className="btn-a-light" onClick={() => setConflicts(null)}>Annulla</button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        {x.stato === "ACCETTATO" && !x.fattura && (
          <button type="button" disabled={pending} className="btn-a-gold flex-[1_1_160px]" onClick={() => run(() => convertToInvoice(x.id), (r) => r.data && onInvoice(r.data.id))}>
            Converti in fattura
          </button>
        )}
        {(x.stato === "RICHIESTA" || x.stato === "BOZZA") && (
          <button type="button" disabled={pending} className="btn-a-dark flex-[1_1_100px]" onClick={() => window.confirm(`Inviare ${x.codice} in PDF via email a ${x.email || "(email mancante)"}?`) && status("INVIATO")}>Invia</button>
        )}
        {x.stato !== "ACCETTATO" && x.stato !== "RIFIUTATO" && (
          <button type="button" disabled={pending} className="btn-a-ok flex-[1_1_100px]" onClick={() => status("ACCETTATO")}>Accetta</button>
        )}
        {x.stato !== "ACCETTATO" && x.stato !== "RIFIUTATO" && (
          <button type="button" disabled={pending} className="btn-a-ko flex-[1_1_100px]" onClick={() => status("RIFIUTATO")}>Rifiuta</button>
        )}
        {(x.stato === "ACCETTATO" || x.stato === "RIFIUTATO") && !x.fattura && (
          <button type="button" disabled={pending} className="btn-a-light flex-[1_1_140px]" onClick={() => status("BOZZA")}>Riporta in bozza</button>
        )}
        <a href={`/admin/pdf/preventivo/${x.id}`} target="_blank" rel="noopener" className="btn-a-light flex-[1_1_100px]">PDF</a>
        <button type="button" disabled={pending} className="btn-a-light flex-[1_1_100px]" onClick={() => run(() => duplicateQuote(x.id), (r) => r.data && onSelect(r.data.id))}>Duplica</button>
        {x.stato !== "ACCETTATO" && !x.fattura && (
          <button
            type="button"
            disabled={pending}
            className="btn-a-light flex-[1_1_100px] text-err"
            onClick={() => window.confirm(`Eliminare ${x.codice}? L'operazione non si può annullare.`) && run(() => deleteQuote(x.id))}
          >
            Elimina
          </button>
        )}
      </div>
      {x.stato === "INVIATO" && <p className="m-0 text-xs text-muted">L&apos;invio dell&apos;email al cliente arriverà con la configurazione email; per ora &quot;Invia&quot; registra solo lo stato.</p>}
    </section>
  );
}

function AddLine({ quoteId, lists: { articoli, kits, categorie } }: { quoteId: string; lists: Lists }) {
  const { run, pending } = useRun();
  const [tipo, setTipo] = useState<"articolo" | "kit" | "libera">("articolo");
  const [ref, setRef] = useState("");
  const kitOptions = useMemo(() => kits.map((k) => ({ id: k.id, label: `${k.nome} · ${formatCHF(k.prezzo)}` })), [kits]);
  const artOptions = useMemo(() => articoli.map((a) => ({ id: a.id, categoriaId: a.categoriaId, label: `${a.nome} (${a.codice}) · ${formatCHF(a.prezzoGiorno)}` })), [articoli]);
  const refId = tipo === "kit" ? ref || kitOptions[0]?.id || "" : ref;

  return (
    <div className="mt-3 flex flex-col gap-2 border border-dashed border-line-strong p-3">
      <span className="text-xs font-semibold tracking-[0.1em] text-muted uppercase">Aggiungi voce</span>
      <div className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor={`tipo-${quoteId}`}>Tipo di voce</label>
        <select id={`tipo-${quoteId}`} value={tipo} onChange={(e) => { setTipo(e.target.value as typeof tipo); setRef(""); }} className="field h-11 w-auto text-sm">
          <option value="articolo">Articolo dal listino</option>
          <option value="kit">Kit</option>
          <option value="libera">Voce libera</option>
        </select>
        {tipo === "libera" ? (
          <FreeLineFields
            id={quoteId}
            pending={pending}
            onAdd={(v) => new Promise<boolean>((resolve) => run(() => addLine(quoteId, { tipo, ...v }), () => resolve(true), () => resolve(false)))}
          />
        ) : (
          <>
            {tipo === "articolo" ? (
              <CategoryArticleSelect id={`ref-${quoteId}`} categories={categorie} articles={artOptions} value={ref} onChange={setRef} />
            ) : (
              <>
                <label className="sr-only" htmlFor={`ref-${quoteId}`}>Kit</label>
                <select id={`ref-${quoteId}`} value={refId} onChange={(e) => setRef(e.target.value)} className="field h-11 min-w-0 flex-[2_1_200px] text-sm">
                  {kitOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
              </>
            )}
            <button type="button" disabled={pending || !refId} className="btn-a-dark" onClick={() => run(() => addLine(quoteId, { tipo, refId }))}>Aggiungi</button>
          </>
        )}
      </div>
    </div>
  );
}

function InfoForm({ quote: x, onDone }: { quote: QuoteDTO; onDone: () => void }) {
  const { run, pending } = useRun();
  const [v, setV] = useState({ nome: x.nome, azienda: x.azienda, email: x.email, telefono: x.telefono, tipoEvento: x.tipoEvento, luogo: x.luogo, persone: x.persone, da: x.da, a: x.a, note: x.note });
  const field = (k: keyof typeof v, label: string, type = "text", wide = false) => (
    <div className={`flex flex-col gap-1 ${wide ? "flex-[1_1_100%]" : "flex-[1_1_160px]"}`}>
      <label htmlFor={`${x.id}-${k}`} className="label">{label}</label>
      <input id={`${x.id}-${k}`} type={type} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className="field h-11 text-sm" />
    </div>
  );
  return (
    <form
      className="flex flex-col gap-3 border-y border-line py-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => updateQuoteInfo(x.id, v), onDone);
      }}
    >
      <div className="flex flex-wrap gap-3">
        {field("nome", "Nome e cognome")}
        {field("azienda", "Azienda")}
        {field("email", "Email", "email")}
        {field("telefono", "Telefono", "tel")}
        {field("tipoEvento", "Tipo di evento")}
        {field("luogo", "Luogo")}
        {field("da", "Data inizio", "date")}
        {field("a", "Data fine", "date")}
        {field("persone", "Persone attese")}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${x.id}-note`} className="label">Note</label>
        <textarea id={`${x.id}-note`} rows={3} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} className="field h-auto py-2 text-sm" />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="btn-a-gold">Salva dati</button>
        <button type="button" className="btn-a-light" onClick={onDone}>Annulla</button>
      </div>
    </form>
  );
}
