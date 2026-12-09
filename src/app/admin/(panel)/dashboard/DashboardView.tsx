"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Chip, Kpi, PageHeader, Tabs, ToastProvider, useRun } from "@/components/admin/ui";
import type { Conflict } from "@/lib/admin/quotes";
import { createQuote, setQuoteStatus } from "../preventivi/actions";
import { toggleTodo } from "./actions";

export type Todo = { key: string; text: string; amount?: string; href: string; done: boolean };
type Rental = { id: string; codice: string; evento: string; cliente: string; date: string; confermato: boolean };
type Props = {
  kpi: { inAttesa: number; daFatturare: string; scadute: number; scaduteImporto: string; fuoriSede: number };
  prossimi: Rental[];
  months: { label: string; value: number }[];
  check: { id: string; nome: string; tot: number; free: number; rep: number }[];
  todos: Todo[];
};

export function DashboardView(props: Props) {
  return (
    <ToastProvider>
      <Dashboard {...props} />
    </ToastProvider>
  );
}

type RentalFilter = "TUTTI" | "CONFERMATO" | "ATTESA";

function Dashboard({ kpi, prossimi, months, check, todos }: Props) {
  const { run, pending } = useRun();
  const router = useRouter();
  const [filter, setFilter] = useState<RentalFilter>("TUTTI");
  const [range, setRange] = useState<6 | 12>(6);
  const [conflict, setConflict] = useState<{ id: string; codice: string; list: Conflict[] } | null>(null);
  const rows = prossimi.filter((r) => filter === "TUTTI" || (filter === "CONFERMATO") === r.confermato);
  const bars = months.slice(-range);
  const max = Math.max(1, ...bars.map((b) => b.value));
  const open = todos.filter((t) => !t.done).length;

  const confirm = (r: Rental, force = false) =>
    run(
      () => setQuoteStatus(r.id, "ACCETTATO", { force }),
      () => setConflict(null),
      (res) => res.data?.conflicts && setConflict({ id: r.id, codice: r.codice, list: res.data.conflicts }),
    );

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Panoramica di preventivi, noleggi, fatture e magazzino">
        <button
          type="button"
          disabled={pending}
          className="btn-a-gold"
          onClick={() => run(createQuote, (r) => r.data && router.push(`/admin/preventivi?id=${r.data.id}`))}
        >
          Nuovo preventivo
        </button>
      </PageHeader>

      <div className="flex flex-wrap gap-5">
        <Kpi label="Noleggi in attesa di conferma" value={String(kpi.inAttesa)} note="Apri i preventivi" href="/admin/preventivi" />
        <Kpi label="Da fatturare" value={kpi.daFatturare} note="Apri le fatture" href="/admin/fatture" />
        <Kpi label="Fatture scadute" value={String(kpi.scadute)} tone="red" note={`${kpi.scaduteImporto} da incassare`} href="/admin/fatture" />
        <Kpi label="Articoli fuori sede" value={String(kpi.fuoriSede)} tone="green" note="Apri il magazzino" href="/admin/magazzino" />
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <section className="panel flex min-w-0 flex-[3_1_520px] flex-col gap-4 p-5 md:p-6" aria-labelledby="h-noleggi">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="h-noleggi" className="m-0 font-display text-lg font-bold">Prossimi noleggi</h2>
            <Tabs
              label="Filtra noleggi"
              value={filter}
              onChange={setFilter}
              items={[
                { value: "TUTTI", label: "Tutti" },
                { value: "CONFERMATO", label: "Confermato" },
                { value: "ATTESA", label: "In attesa" },
              ]}
            />
          </div>
          {conflict && (
            <div role="alert" className="flex flex-col gap-2 border border-[#8A2A1E]/30 bg-err-bg p-4 text-sm">
              <strong>{conflict.codice}: magazzino insufficiente nelle date richieste</strong>
              <ul className="m-0 pl-5">
                {conflict.list.map((c) => <li key={c.articoloId}>{c.nome}: richiesti {c.richiesti}, liberi {c.liberi}</li>)}
              </ul>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={pending} className="btn-a-ko" onClick={() => { const r = prossimi.find((p) => p.id === conflict.id); if (r) confirm(r, true); }}>Conferma comunque</button>
                <Link href={`/admin/preventivi?id=${conflict.id}`} className="btn-a-light">Apri preventivo</Link>
                <button type="button" className="btn-a-light" onClick={() => setConflict(null)}>Annulla</button>
              </div>
            </div>
          )}
          <div className="overflow-x-auto">
            <div className="flex min-w-[560px] gap-3 border-b border-line pb-3 text-xs font-semibold tracking-[0.1em] text-muted uppercase">
              <span className="flex-[1.6]">Evento</span>
              <span className="flex-[1.4]">Cliente</span>
              <span className="flex-[1.4]">Date</span>
              <span className="flex-[1]">Stato</span>
              <span className="flex-[1] text-right">Azione</span>
            </div>
            {rows.length === 0 && <p className="m-0 py-5 text-sm text-muted">Nessun noleggio in programma.</p>}
            {rows.map((r) => (
              <div key={r.id} className="flex min-w-[560px] items-center gap-3 border-b border-[#EFEBDD] py-3 text-sm">
                <Link href={`/admin/preventivi?id=${r.id}`} className="min-w-0 flex-[1.6] truncate font-semibold text-ink no-underline hover:underline">
                  {r.evento} <span className="font-normal text-muted">· {r.codice}</span>
                </Link>
                <span className="min-w-0 flex-[1.4] truncate">{r.cliente}</span>
                <span className="flex-[1.4] text-muted">{r.date}</span>
                <span className="flex-[1]"><Chip tone={r.confermato ? "green" : "yellow"}>{r.confermato ? "Confermato" : "In attesa"}</Chip></span>
                <span className="flex-[1] text-right">
                  {!r.confermato && <button type="button" disabled={pending} className="btn-a-light min-h-10 px-3" onClick={() => confirm(r)}>Conferma</button>}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel flex min-w-0 flex-[2_1_340px] flex-col gap-4 p-5 md:p-6" aria-labelledby="h-fatt">
          <div className="flex items-center justify-between gap-3">
            <h2 id="h-fatt" className="m-0 font-display text-lg font-bold">Fatturato</h2>
            <div className="flex gap-2" role="group" aria-label="Periodo">
              {([6, 12] as const).map((g) => (
                <button key={g} type="button" aria-pressed={range === g} onClick={() => setRange(g)} className={range === g ? "btn-a-dark min-h-11 px-3.5 text-[13px]" : "btn-a-light min-h-11 px-3.5 text-[13px]"}>
                  {g} mesi
                </button>
              ))}
            </div>
          </div>
          <div className="flex h-[210px] items-end gap-2 pt-2" role="img" aria-label={`Fatturato degli ultimi ${range} mesi: ${bars.map((b) => `${b.label} ${(b.value / 100_000).toFixed(1)} mila CHF`).join(", ")}`}>
            {bars.map((b, i) => {
              const last = i === bars.length - 1;
              return (
                <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-xs font-semibold">{b.value ? (b.value / 100_000).toFixed(1) : "–"}</span>
                  <div className={last ? "w-full bg-gold/45" : "w-full bg-gold"} style={{ height: `${(b.value / max) * 150}px`, minHeight: b.value ? 2 : 0 }} />
                  <span className="text-xs text-muted">{b.label}</span>
                </div>
              );
            })}
          </div>
          <span className="text-xs text-muted">Migliaia di CHF, imponibile delle fatture emesse. L&apos;ultimo mese è in corso.</span>
        </section>
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <section className="panel flex min-w-0 flex-[1_1_340px] flex-col gap-4 p-5 md:p-6" aria-labelledby="h-mag">
          <div className="flex items-center justify-between gap-3">
            <h2 id="h-mag" className="m-0 font-display text-lg font-bold">Magazzino: da controllare</h2>
            <Link href="/admin/magazzino" className="btn-a-light">Apri</Link>
          </div>
          {check.length === 0 && <p className="m-0 text-sm text-muted">Tutto in ordine.</p>}
          {check.map((s) => (
            <Link key={s.id} href={`/admin/magazzino?id=${s.id}`} className="flex flex-col gap-1.5 text-ink no-underline">
              <span className="flex justify-between gap-3 text-sm">
                <span className="truncate font-semibold">{s.nome}</span>
                <span className="shrink-0 text-muted">{s.free} di {s.tot} disponibili{s.rep > 0 && ` · ${s.rep} in riparazione`}</span>
              </span>
              <span className="h-2 w-full bg-[#ECE9DF]"><span className={`block h-full ${s.free / s.tot < 0.25 ? "bg-[#8A2A1E]" : "bg-gold"}`} style={{ width: `${Math.max(0, s.free / s.tot) * 100}%` }} /></span>
            </Link>
          ))}
        </section>

        <section className="panel flex min-w-0 flex-[1_1_340px] flex-col gap-3 p-5 md:p-6" aria-labelledby="h-todo">
          <div className="flex items-center gap-3">
            <h2 id="h-todo" className="m-0 font-display text-lg font-bold">Da fare</h2>
            <span className="bg-ink px-2 py-0.5 text-xs font-bold text-white">{open}</span>
          </div>
          {todos.length === 0 && <p className="m-0 text-sm text-muted">Niente da fare per ora.</p>}
          {todos.map((t) => (
            <div key={t.key} className="flex items-center gap-3 border-b border-[#EFEBDD] pb-2.5 text-sm">
              <input
                type="checkbox"
                aria-label={`Fatto: ${t.text}`}
                checked={t.done}
                disabled={pending}
                onChange={(e) => run(() => toggleTodo(t.key, e.target.checked))}
                className="h-5 w-5 shrink-0 accent-[#C9A94A]"
              />
              <Link href={t.href} className={`min-w-0 flex-1 no-underline hover:underline ${t.done ? "text-muted line-through" : "text-ink"}`}>{t.text}</Link>
              {t.amount && <span className="shrink-0 font-semibold">{t.amount}</span>}
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
