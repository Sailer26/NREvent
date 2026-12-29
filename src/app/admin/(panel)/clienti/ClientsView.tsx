"use client";

import Link from "next/link";
import { useState } from "react";
import { ClientForm, NewClientDialog } from "@/components/admin/clients";
import { PageHeader, SearchBox, ToastProvider, useRun } from "@/components/admin/ui";
import { clientLabel, type ClientDTO } from "@/lib/clients";
import { deleteClient, updateClient } from "./actions";

export type ClientRow = ClientDTO & {
  updatedAt: string;
  preventivi: { id: string; codice: string; tipoEvento: string }[];
  fatture: { id: string; codice: string }[];
};

export function ClientsView(props: { clients: ClientRow[]; initialId?: string }) {
  return (
    <ToastProvider>
      <Clients {...props} />
    </ToastProvider>
  );
}

function Clients({ clients, initialId }: { clients: ClientRow[]; initialId?: string }) {
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState(initialId ?? clients[0]?.id);
  const [creating, setCreating] = useState(false);
  const term = q.toLowerCase().trim();
  const rows = clients.filter((c) => !term || `${c.azienda} ${c.nome} ${c.email} ${c.telefono} ${c.localita}`.toLowerCase().includes(term));
  const sel = clients.find((c) => c.id === selectedId) ?? rows[0];

  return (
    <>
      <PageHeader title="Clienti" subtitle="Anagrafica da scegliere nei preventivi e nelle fatture">
        <button type="button" className="btn-a-gold" onClick={() => setCreating(true)}>Nuovo cliente</button>
      </PageHeader>
      <NewClientDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false);
          setSelectedId(id);
        }}
      />

      <div className="flex">
        <SearchBox id="q" label="Cerca cliente" placeholder="Cerca nome, azienda, email, località" value={q} onChange={setQ} />
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <section className="panel flex min-w-0 flex-[2_1_360px] flex-col" aria-label="Elenco clienti">
          <div className="flex gap-3 border-b border-line px-5 py-3.5 text-xs font-semibold tracking-[0.1em] text-muted uppercase">
            <span className="flex-[2]">Cliente</span>
            <span className="flex-[1.4]">Contatti</span>
            <span className="flex-[0.8] text-right">Documenti</span>
          </div>
          {rows.length === 0 && <p className="m-0 px-5 py-6 text-sm text-muted">{clients.length ? "Nessun cliente trovato." : "Nessun cliente. Aggiungine uno con \u201cNuovo cliente\u201d."}</p>}
          {rows.map((c) => {
            const on = c.id === sel?.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => setSelectedId(c.id)}
                className={`flex w-full cursor-pointer items-center gap-3 border-0 border-b border-l-[3px] border-b-[#EFEBDD] px-5 py-4 text-left text-sm text-ink ${on ? "border-l-gold bg-paper" : "border-l-transparent bg-white"}`}
              >
                <span className="flex min-w-0 flex-[2] flex-col gap-0.5">
                  <span className="truncate font-semibold">{c.azienda || c.nome || "[Senza nome]"}</span>
                  <span className="truncate text-[13px] text-muted">{c.azienda ? c.nome : c.localita}</span>
                </span>
                <span className="flex min-w-0 flex-[1.4] flex-col gap-0.5 text-[13px] text-muted">
                  <span className="truncate">{c.email}</span>
                  <span className="truncate">{c.telefono}</span>
                </span>
                <span className="flex-[0.8] text-right text-[13px] text-muted">{c.preventivi.length + c.fatture.length}</span>
              </button>
            );
          })}
        </section>

        {sel ? <ClientDetail key={`${sel.id}-${sel.updatedAt}`} c={sel} /> : <section className="panel flex-[3_1_420px] p-7 text-sm text-muted">Nessun cliente selezionato.</section>}
      </div>
    </>
  );
}

function ClientDetail({ c }: { c: ClientRow }) {
  const { run, pending } = useRun();
  return (
    <section className="panel flex min-w-0 flex-[3_1_420px] flex-col gap-5 border-t-[3px] border-t-gold p-5 md:p-7" aria-label={`Dettaglio ${clientLabel(c)}`}>
      <span className="font-display text-[22px] font-bold">{clientLabel(c)}</span>
      <ClientForm id={`cl-${c.id}`} initial={c} submitLabel="Salva" pending={pending} onSubmit={(v) => run(() => updateClient(c.id, v))} />

      <div className="flex flex-col gap-2 border-t border-line pt-4 text-sm">
        <span className="label">Preventivi</span>
        {c.preventivi.length === 0 ? <span className="text-muted">Nessuno.</span> : (
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {c.preventivi.map((p) => <Link key={p.id} href={`/admin/preventivi?id=${p.id}`} className="font-semibold text-gold-dark">{p.codice} · {p.tipoEvento}</Link>)}
          </div>
        )}
        <span className="label mt-2">Fatture</span>
        {c.fatture.length === 0 ? <span className="text-muted">Nessuna.</span> : (
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {c.fatture.map((f) => <Link key={f.id} href={`/admin/fatture?id=${f.id}`} className="font-semibold text-gold-dark">{f.codice}</Link>)}
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={pending}
        className="btn-a-light self-start text-err"
        onClick={() => window.confirm(`Eliminare ${clientLabel(c)} dall'anagrafica? Preventivi e fatture restano con i loro dati.`) && run(() => deleteClient(c.id))}
      >
        Elimina cliente
      </button>
    </section>
  );
}
