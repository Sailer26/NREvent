"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { AvailabilityNote } from "@/components/site/AvailabilityNote";
import { cart, useCart } from "@/lib/cart";
import { rentalDays } from "@/lib/dates";
import { checkAvailability, type AvailabilityResult } from "../catalogo/actions";
import { submitQuote, type QuoteState } from "./actions";
import { serviziRichiesti, tipiEvento } from "./options";

export type QuoteArticle = { id: string; nome: string; categoria: string };

const legend = "mb-5 p-0 font-display text-[22px] font-bold";

function Field({ id, label, error, className = "", ...input }: { id: string; label: string; error?: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} name={id} className="field" aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} {...input} />
      {error && <span id={`${id}-err`} className="text-[13px] text-err">{error}</span>}
    </div>
  );
}

export function QuoteForm({ articles }: { articles: QuoteArticle[] }) {
  const [state, action, pending] = useActionState<QuoteState, FormData>(submitQuote, {});
  const { items, da = "", a = "" } = useCart();
  const [pick, setPick] = useState(articles[0]?.id ?? "");
  const [avail, setAvail] = useState<AvailabilityResult | null>(null);
  const startedAt = useRef(0);
  const e = state.errors ?? {};
  const dateErr = da && a && a < da ? "La data di fine precede quella di inizio" : e.a;
  const days = rentalDays(da, a || null);
  const idsKey = items.map((i) => i.id).join(",");

  useEffect(() => {
    startedAt.current = Date.now();
  }, [state.ref]);

  // Dopo l'invio riuscito il carrello si svuota.
  useEffect(() => {
    if (state.ref) cart.clear();
  }, [state.ref]);

  useEffect(() => {
    if (!da || (a && a < da) || !idsKey) return;
    let alive = true;
    checkAvailability({ ids: idsKey.split(","), da, a: a || da }).then((r) => alive && setAvail(r));
    return () => {
      alive = false;
    };
  }, [idsKey, da, a]);

  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
    fd.set("items", JSON.stringify(items.map((i) => ({ id: i.id, qty: i.qty }))));
    fd.set("startedAt", String(startedAt.current));
    startTransition(() => action(fd));
  }

  const showAvail = !!da && !dateErr && avail;

  return (
    <div className="flex flex-wrap items-start gap-10">
      <form onSubmit={onSubmit} noValidate key={state.ref ?? "form"} className="flex min-w-0 flex-[2_1_560px] flex-col gap-10">
        {state.ref && (
          <div role="status" className="flex flex-col gap-2 border border-l-4 border-gold bg-white p-6">
            <span className="font-display text-xl font-bold">Richiesta {state.ref} inviata</span>
            <span className="text-[15px] leading-relaxed text-muted">Grazie. Ti risponderemo al più presto all&apos;indirizzo {state.email}.</span>
          </div>
        )}
        {(Object.keys(e).length > 0) && (
          <div role="alert" data-form-alert className="border-l-4 border-err bg-err-bg px-5 py-4 text-[15px] text-[#5E1B12]">
            {e.form ?? "Controlla i campi evidenziati prima di inviare la richiesta."}
          </div>
        )}

        <fieldset className="m-0 flex min-w-0 flex-col gap-5 border-0 p-0">
          <legend className={legend}>1. L&apos;evento</legend>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="tipo" className="label">Tipo di evento</label>
            <select id="tipo" name="tipo" className="field" defaultValue={tipiEvento[0]}>
              {tipiEvento.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap gap-5">
            <Field id="luogo" label="Luogo" placeholder="Località e sede" className="flex-[1_1_240px]" />
            <Field id="da" label="Data inizio" type="date" value={da} onChange={(ev) => cart.setDates(ev.target.value, a)} error={e.da && !da ? e.da : undefined} className="flex-[1_1_160px]" />
            <Field id="a" label="Data fine" type="date" value={a} min={da || undefined} onChange={(ev) => cart.setDates(da, ev.target.value)} error={dateErr || undefined} className="flex-[1_1_160px]" />
            <Field id="persone" label="Persone attese" inputMode="numeric" placeholder="0" className="flex-[1_1_160px]" />
          </div>
        </fieldset>

        <fieldset className="m-0 flex min-w-0 flex-col gap-3.5 border-0 p-0">
          <legend className={legend}>2. Di cosa hai bisogno</legend>
          <div className="flex flex-wrap gap-3">
            {serviziRichiesti.map((s) => (
              <label key={s} className="flex min-h-12 flex-[1_1_240px] cursor-pointer items-center gap-3 rounded-[2px] border border-line-strong bg-white px-4 text-[15px] has-[:checked]:border-gold has-[:checked]:bg-[#F6EBC7]">
                <input type="checkbox" name="servizi" value={s} className="h-5 w-5 accent-gold" />
                {s}
              </label>
            ))}
          </div>
          <div className="mt-2 flex flex-col gap-1.5">
            <label htmlFor="note" className="label">Descrizione e richieste particolari</label>
            <textarea id="note" name="note" rows={5} placeholder="Programma, esigenze tecniche, vincoli di orario o di accesso" className="field h-auto resize-y py-3" />
          </div>
          {e.items && <span className="text-[13px] text-err">{e.items}</span>}
        </fieldset>

        <fieldset className="m-0 flex min-w-0 flex-col gap-5 border-0 p-0">
          <legend className={legend}>3. I tuoi dati</legend>
          <div className="flex flex-wrap gap-5">
            <Field id="nome" label="Nome e cognome" autoComplete="name" error={e.nome} className="flex-[1_1_240px]" />
            <Field id="azienda" label="Azienda o associazione" autoComplete="organization" className="flex-[1_1_240px]" />
            <Field id="email" label="Email" type="email" autoComplete="email" placeholder="nome@dominio.ch" error={e.email} className="flex-[1_1_240px]" />
            <Field id="telefono" label="Telefono" type="tel" autoComplete="tel" className="flex-[1_1_240px]" />
          </div>
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-normal text-muted">
            <input type="checkbox" name="consenso" className="m-0 h-5 w-5 flex-none accent-gold" aria-invalid={!!e.consenso} />
            <span>
              Ho letto l&apos;<Link href="/privacy" className="font-semibold text-gold-dark">informativa sulla privacy</Link> e acconsento al trattamento dei dati per rispondere alla richiesta.
            </span>
          </label>
          {e.consenso && <span className="text-[13px] text-err">{e.consenso}</span>}
        </fieldset>

        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor="website">Sito web</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <button type="submit" disabled={pending} className="btn-gold min-h-14 cursor-pointer self-start border-0 px-9 disabled:opacity-60">
          {pending ? "Invio…" : "Invia richiesta"}
        </button>
      </form>

      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-[18px] border border-t-[3px] border-line border-t-gold bg-white p-7" aria-label="Articoli selezionati">
        <span className="font-display text-xs font-bold tracking-[0.2em] uppercase">Articoli selezionati</span>
        {items.length === 0 && (
          <span className="text-sm leading-relaxed text-muted">Nessun articolo selezionato. Aggiungine dal menu qui sotto o dal catalogo.</span>
        )}
        {items.map((it) => {
          const av = showAvail ? avail[it.id] : undefined;
          return (
            <div key={it.id} className="flex flex-col gap-2 border-b border-line pb-3.5">
              <span className="text-[15px] font-semibold">{it.nome}</span>
              {av && <AvailabilityNote liberi={av.liberi} richiesti={it.qty} />}
              <div className="flex items-center gap-1.5">
                <button type="button" aria-label={`Diminuisci quantità di ${it.nome}`} onClick={() => cart.setQty(it.id, it.qty - 1)} className="h-11 w-11 cursor-pointer rounded-[2px] border border-line-strong bg-white text-lg">−</button>
                <span className="min-w-9 text-center font-semibold">{it.qty}</span>
                <button type="button" aria-label={`Aumenta quantità di ${it.nome}`} onClick={() => cart.setQty(it.id, it.qty + 1)} className="h-11 w-11 cursor-pointer rounded-[2px] border border-line-strong bg-white text-lg">+</button>
                <button type="button" onClick={() => cart.remove(it.id)} className="ml-auto min-h-11 cursor-pointer border-0 bg-transparent px-3 text-sm font-semibold text-err">Rimuovi</button>
              </div>
            </div>
          );
        })}
        {articles.length > 0 && (
          <div className="flex flex-col gap-2">
            <label htmlFor="add" className="label">Aggiungi un articolo</label>
            <select id="add" value={pick} onChange={(ev) => setPick(ev.target.value)} className="field">
              {articles.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
            </select>
            <button
              type="button"
              onClick={() => {
                const art = articles.find((x) => x.id === pick);
                if (art) cart.add(art);
              }}
              className="min-h-11 cursor-pointer rounded-[2px] border border-ink bg-white font-display text-[13px] font-bold tracking-[0.06em] text-ink uppercase"
            >
              Aggiungi
            </button>
          </div>
        )}
        <div className="flex justify-between pt-1 text-sm">
          <span className="text-muted">Giorni di noleggio</span>
          <span className="font-semibold">{days}</span>
        </div>
        <Link href="/catalogo" className="link-underline self-start text-ink">Sfoglia il catalogo</Link>
        <p className="m-0 text-[13px] leading-relaxed text-muted">Il preventivo include prezzi, trasporto e montaggio.</p>
      </aside>
    </div>
  );
}
