"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { sendContact, type ContactState } from "./actions";
import { motivi } from "./motivi";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContact, {});
  const [msgLen, setMsgLen] = useState(0);
  // Data di apertura del modulo, usata dal filtro anti-spam (invii troppo rapidi).
  // Ora di apertura del modulo, impostata dopo il caricamento così la pagina resta statica.
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, [state.ok]);
  const e = state.errors ?? {};
  const hasFieldErr = !!(e.nome || e.email || e.messaggio);

  return (
    <form
      // Invio manuale: con `action={...}` React svuota il modulo anche quando ci sono errori.
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        fd.set("startedAt", String(startedAt.current));
        startTransition(() => action(fd));
      }}
      key={state.ok ? "sent" : "form"}
      noValidate
      className="flex min-w-0 flex-[1.4_1_420px] flex-col gap-5 border border-t-[3px] border-line border-t-gold bg-white p-6 md:p-9"
    >
      <h2 className="m-0 font-display text-[26px] font-bold">Inviaci un messaggio</h2>

      {state.ok && (
        <div role="status" className="border-l-4 border-gold bg-paper px-5 py-4 text-[15px] leading-relaxed">
          Grazie{state.firstName ? ` ${state.firstName}` : ""}, il messaggio è stato inviato. Ti risponderemo al più presto.
        </div>
      )}
      {(hasFieldErr || e.form) && (
        <div role="alert" data-form-alert className="border-l-4 border-err bg-err-bg px-[18px] py-3.5 text-sm text-[#5E1B12]">
          {e.form ?? "Controlla i campi evidenziati."}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="motivo" className="label">Motivo del contatto</label>
        <select id="motivo" name="motivo" className="field" defaultValue={motivi[0]}>
          {motivi.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      <div className="flex flex-wrap gap-5">
        <div className="flex flex-[1_1_200px] flex-col gap-1.5">
          <label htmlFor="nome" className="label">Nome e cognome</label>
          <input id="nome" name="nome" type="text" autoComplete="name" required className="field" aria-invalid={!!e.nome} aria-describedby={e.nome ? "nome-err" : undefined} />
          {e.nome && <span id="nome-err" className="text-[13px] text-err">{e.nome}</span>}
        </div>
        <div className="flex flex-[1_1_200px] flex-col gap-1.5">
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="field" aria-invalid={!!e.email} aria-describedby={e.email ? "email-err" : undefined} />
          {e.email && <span id="email-err" className="text-[13px] text-err">{e.email}</span>}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="telefono" className="label">Telefono (facoltativo)</label>
        <input id="telefono" name="telefono" type="tel" autoComplete="tel" className="field" />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="messaggio" className="label">Messaggio</label>
        <textarea
          id="messaggio"
          name="messaggio"
          rows={6}
          required
          onInput={(ev) => setMsgLen(ev.currentTarget.value.length)}
          aria-invalid={!!e.messaggio}
          aria-describedby="messaggio-info"
          className="field h-auto resize-y py-3"
        />
        <div id="messaggio-info" className="flex justify-between gap-3 text-[13px]">
          <span className="text-err">{e.messaggio}</span>
          <span className="text-muted">{msgLen} caratteri</span>
        </div>
      </div>

      {/* Anti-spam: campo invisibile alle persone. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Sito web</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button type="submit" disabled={pending} className="btn-gold cursor-pointer self-start border-0 px-9 disabled:opacity-60">
        {pending ? "Invio…" : "Invia messaggio"}
      </button>
      <span className="text-[13px] leading-normal text-muted">
        Per un evento specifico usa il modulo di{" "}
        <Link href="/preventivo" className="font-semibold text-gold-dark">richiesta preventivo</Link>. I dati inviati sono trattati secondo
        l&apos;<Link href="/privacy" className="font-semibold text-gold-dark">informativa sulla privacy</Link>.
      </span>
    </form>
  );
}
