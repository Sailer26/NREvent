"use client";

import { useState } from "react";
import { Chip, Kpi, PageHeader, Tabs, ToastProvider, useRun } from "@/components/admin/ui";
import { invoiceStatus, type InvoiceView } from "@/lib/admin/status";
import { formatDay } from "@/lib/dates";
import { formatCHF, formatRate } from "@/lib/money";
import { createInvoiceFromQuote, deleteDraftInvoice, emitInvoice, markPaid, sendReminder, updateInvoiceInfo } from "./actions";

export type InvoiceDTO = {
  id: string;
  codice: string;
  view: InvoiceView;
  cliente: string;
  email: string;
  indirizzo: string;
  preventivo: string | null;
  emessaIl: string;
  scadenza: string;
  pagataIl: string;
  solleciti: number;
  imponibile: number;
  iva: number;
  arrotondamento: number;
  totale: number;
  ivaBp: number;
};

type Filter = "TUTTE" | InvoiceView;
const VIEWS: InvoiceView[] = ["BOZZA", "EMESSA", "SCADUTA", "PAGATA"];

export function InvoicesView(props: { invoices: InvoiceDTO[]; initialId?: string; daFatturare: { id: string; label: string }[]; qrMissing?: string }) {
  return (
    <ToastProvider>
      <Invoices {...props} />
    </ToastProvider>
  );
}

function Invoices({ invoices, initialId, daFatturare, qrMissing }: { invoices: InvoiceDTO[]; initialId?: string; daFatturare: { id: string; label: string }[]; qrMissing?: string }) {
  const { run, pending } = useRun();
  const [filter, setFilter] = useState<Filter>("TUTTE");
  const [selectedId, setSelectedId] = useState(initialId ?? invoices[0]?.id);
  const [pick, setPick] = useState("");
  const rows = invoices.filter((i) => filter === "TUTTE" || i.view === filter);
  const sel = invoices.find((i) => i.id === selectedId) ?? rows[0];
  const sum = (vs: InvoiceView[]) => invoices.filter((i) => vs.includes(i.view)).reduce((s, i) => s + i.totale, 0);
  const tabs = [
    { value: "TUTTE" as Filter, label: `Tutte (${invoices.length})` },
    ...VIEWS.map((v) => ({ value: v as Filter, label: `${invoiceStatus[v].label} (${invoices.filter((i) => i.view === v).length})` })),
  ];
  const quoteId = pick || daFatturare[0]?.id;

  return (
    <>
      <PageHeader title="Fatture" subtitle="Emissione, incassi e solleciti">
        {daFatturare.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="nuova-da" className="sr-only">Preventivo accettato da fatturare</label>
            <select id="nuova-da" value={quoteId} onChange={(e) => setPick(e.target.value)} className="field h-11 w-auto max-w-[320px] text-sm">
              {daFatturare.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}
            </select>
            <button type="button" disabled={pending} className="btn-a-gold" onClick={() => run(() => createInvoiceFromQuote(quoteId!), (r) => r.data && setSelectedId(r.data.id))}>
              Nuova fattura
            </button>
          </div>
        ) : (
          <span className="text-sm text-muted">Nessun preventivo accettato da fatturare</span>
        )}
      </PageHeader>

      <div className="flex flex-wrap gap-5">
        <Kpi label="Da incassare" value={formatCHF(sum(["EMESSA", "SCADUTA"]))} />
        <Kpi label="Scadute" value={formatCHF(sum(["SCADUTA"]))} tone="red" />
        <Kpi label="Incassato" value={formatCHF(sum(["PAGATA"]))} tone="green" />
      </div>

      <Tabs label="Filtra per stato" items={tabs} value={filter} onChange={setFilter} />

      <div className="flex flex-wrap items-start gap-6">
        <section className="panel flex min-w-0 flex-[3_1_460px] flex-col overflow-x-auto" aria-label="Elenco fatture">
          <div className="flex min-w-[520px] gap-3 border-b border-line px-5 py-3.5 text-xs font-semibold tracking-[0.1em] text-muted uppercase">
            <span className="flex-[1.1]">Numero</span>
            <span className="flex-[2]">Cliente</span>
            <span className="flex-[1.2]">Scadenza</span>
            <span className="flex-[1.3] text-right">Importo</span>
            <span className="flex-[1.1] text-right">Stato</span>
          </div>
          {rows.length === 0 && <p className="m-0 px-5 py-6 text-sm text-muted">Nessuna fattura.</p>}
          {rows.map((i) => {
            const on = i.id === sel?.id;
            return (
              <button
                key={i.id}
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => setSelectedId(i.id)}
                className={`flex w-full min-w-[520px] cursor-pointer items-center gap-3 border-0 border-b border-l-[3px] border-b-[#EFEBDD] px-5 py-4 text-left text-sm text-ink ${on ? "border-l-gold bg-paper" : "border-l-transparent bg-white"}`}
              >
                <span className="flex-[1.1] font-semibold">{i.codice}</span>
                <span className="min-w-0 flex-[2] truncate">{i.cliente}</span>
                <span className="flex-[1.2] text-muted">{i.scadenza ? formatDay(i.scadenza) : "—"}</span>
                <span className="flex-[1.3] text-right">{formatCHF(i.totale)}</span>
                <span className="flex-[1.1] text-right"><Chip tone={invoiceStatus[i.view].tone}>{invoiceStatus[i.view].label}</Chip></span>
              </button>
            );
          })}
        </section>
        {sel ? <InvoiceDetail key={sel.id} inv={sel} qrMissing={qrMissing} /> : <section className="panel flex-[2_1_340px] p-7 text-sm text-muted">Nessuna fattura. Converti un preventivo accettato per crearne una.</section>}
      </div>
    </>
  );
}

function InvoiceDetail({ inv: i, qrMissing }: { inv: InvoiceDTO; qrMissing?: string }) {
  const { run, pending } = useRun();
  const [v, setV] = useState({ cliente: i.cliente, email: i.email, indirizzo: i.indirizzo });
  const draft = i.view === "BOZZA";
  const st = invoiceStatus[i.view];
  return (
    <section className="panel flex min-w-0 flex-[2_1_340px] flex-col gap-5 border-t-[3px] border-t-gold p-5 md:p-7" aria-label={`Dettaglio ${i.codice}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-display text-[22px] font-bold">{i.codice}</span>
          <span className="text-sm text-muted">{i.cliente}</span>
          <span className="text-sm text-muted">
            {i.emessaIl ? `Emessa il ${formatDay(i.emessaIl)} · scade il ${formatDay(i.scadenza)}` : "Non ancora emessa"}
            {i.pagataIl && ` · pagata il ${formatDay(i.pagataIl)}`}
          </span>
          {i.solleciti > 0 && <span className="text-sm text-err">{i.solleciti} {i.solleciti === 1 ? "sollecito" : "solleciti"}</span>}
        </div>
        <Chip tone={st.tone}>{st.label}</Chip>
      </div>

      {draft ? (
        <form
          className="flex flex-col gap-3 border-y border-line py-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => updateInvoiceInfo(i.id, v));
          }}
        >
          <div className="flex flex-col gap-1">
            <label htmlFor={`cl-${i.id}`} className="label">Cliente</label>
            <input id={`cl-${i.id}`} value={v.cliente} onChange={(e) => setV({ ...v, cliente: e.target.value })} className="field h-11 text-sm" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={`em-${i.id}`} className="label">Email</label>
            <input id={`em-${i.id}`} type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className="field h-11 text-sm" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={`ind-${i.id}`} className="label">Indirizzo di fatturazione</label>
            <textarea id={`ind-${i.id}`} rows={3} value={v.indirizzo} onChange={(e) => setV({ ...v, indirizzo: e.target.value })} placeholder={"Via e numero\nCAP Località"} className="field h-auto py-2 text-sm" />
          </div>
          <button type="submit" disabled={pending} className="btn-a-light self-start">Salva dati</button>
        </form>
      ) : (
        <div className="flex flex-col gap-1.5 border-y border-line py-3.5 text-sm">
          <span className="font-semibold">Noleggio attrezzature e servizi tecnici</span>
          <span className="text-[13px] text-muted">{i.preventivo ? `Rif. ${i.preventivo} · ` : ""}pagamento a 30 giorni</span>
          {i.indirizzo && <span className="whitespace-pre-line text-[13px] text-muted">{i.indirizzo}</span>}
        </div>
      )}

      <div className="flex flex-col gap-2 text-sm">
        <div className="flex justify-between"><span className="text-muted">Imponibile</span><span>{formatCHF(i.imponibile)}</span></div>
        {i.ivaBp > 0 ? (
          <div className="flex justify-between"><span className="text-muted">IVA {formatRate(i.ivaBp)}</span><span>{formatCHF(i.iva)}</span></div>
        ) : (
          <div className="flex justify-between"><span className="text-muted">Senza IVA</span><span>—</span></div>
        )}
        {draft && <span className="text-xs text-muted">In bozza l&apos;IVA segue le Impostazioni; all&apos;emissione l&apos;importo diventa definitivo.</span>}
        {i.arrotondamento > 0 && <div className="flex justify-between"><span className="text-muted">Arrotondamento</span><span>{formatCHF(i.arrotondamento)}</span></div>}
        <div className="flex justify-between border-t border-line pt-2.5 font-display text-lg font-bold"><span>Totale</span><span>{formatCHF(i.totale)}</span></div>
      </div>

      {qrMissing && <p className="m-0 border border-dashed border-line-strong p-3 text-[13px] text-muted">PDF senza QR-fattura: {qrMissing} (in <code>src/lib/site.ts</code>).</p>}

      <div className="flex flex-wrap gap-2.5">
        {draft && <button type="button" disabled={pending} className="btn-a-gold flex-[1_1_160px]" onClick={() => window.confirm(`Emettere ${i.codice}? Il numero diventa definitivo${i.email ? ` e la fattura parte via email a ${i.email}` : ""}.`) && run(() => emitInvoice(i.id))}>Emetti fattura</button>}
        {(i.view === "EMESSA" || i.view === "SCADUTA") && (
          <button type="button" disabled={pending} className="btn-a-gold flex-[1_1_160px]" onClick={() => run(() => markPaid(i.id))}>Segna come pagata</button>
        )}
        <a href={`/admin/pdf/fattura/${i.id}`} target="_blank" rel="noopener" className="btn-a-dark flex-[1_1_100px]">Scarica PDF</a>
        {(i.view === "EMESSA" || i.view === "SCADUTA") && (
          <button type="button" disabled={pending} className="btn-a-light flex-[1_1_100px]" onClick={() => window.confirm(`Inviare un sollecito a ${i.email || i.cliente}?`) && run(() => sendReminder(i.id))}>Sollecito</button>
        )}
        {draft && (
          <button type="button" disabled={pending} className="btn-a-light flex-[1_1_100px] text-err" onClick={() => window.confirm(`Eliminare la bozza ${i.codice}?`) && run(() => deleteDraftInvoice(i.id))}>
            Elimina bozza
          </button>
        )}
      </div>
    </section>
  );
}
