"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/app/admin/(panel)/clienti/actions";
import type { ActionResult } from "@/lib/admin/result";
import { clientLabel, emptyClient, type ClientData, type ClientDTO } from "@/lib/clients";
import { useRun } from "./ui";

/** Campi dell'anagrafica cliente: usati nella pagina Clienti e nel modulo "Nuovo cliente". */
export function ClientForm({
  id,
  initial,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  id: string;
  initial: ClientData;
  submitLabel: string;
  pending: boolean;
  onSubmit: (v: ClientData) => void;
  onCancel?: () => void;
}) {
  // Solo i campi dell'anagrafica (initial può essere un oggetto più grande).
  const [v, setV] = useState<ClientData>(() => Object.fromEntries(Object.keys(emptyClient).map((k) => [k, initial[k as keyof ClientData] ?? ""])) as ClientData);
  const field = (k: keyof ClientData, label: string, opts: { type?: string; cls?: string; auto?: string } = {}) => (
    <div className={`flex flex-col gap-1 ${opts.cls ?? "flex-[1_1_200px]"}`}>
      <label htmlFor={`${id}-${k}`} className="label">{label}</label>
      <input id={`${id}-${k}`} type={opts.type ?? "text"} autoComplete={opts.auto ?? "off"} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className="field h-11 text-sm" />
    </div>
  );
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(v);
      }}
    >
      <div className="flex flex-wrap gap-3">
        {field("azienda", "Azienda")}
        {field("nome", "Nome e cognome")}
        {field("email", "Email", { type: "email" })}
        {field("telefono", "Telefono", { type: "tel" })}
        {field("via", "Via e numero", { cls: "flex-[1_1_100%]" })}
        {field("cap", "CAP", { cls: "flex-[0_1_110px]" })}
        {field("localita", "Località", { cls: "flex-[1_1_180px]" })}
        {field("paese", "Paese", { cls: "flex-[0_1_90px]" })}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-note`} className="label">Note</label>
        <textarea id={`${id}-note`} rows={2} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} className="field h-auto py-2 text-sm" />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className="btn-a-gold">{submitLabel}</button>
        {onCancel && <button type="button" className="btn-a-light" onClick={onCancel}>Annulla</button>}
      </div>
    </form>
  );
}

/** Finestra "Nuovo cliente" sopra la pagina: crea il cliente e restituisce il suo id. */
export function NewClientDialog({ open, initial, onClose, onCreated }: { open: boolean; initial?: Partial<ClientData>; onClose: () => void; onCreated: (id: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { run, pending } = useRun();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="nuovo-cliente-titolo"
      className="m-auto w-[min(640px,calc(100vw-24px))] border-0 border-t-[3px] border-t-gold bg-white p-5 text-ink backdrop:bg-black/50 md:p-7"
    >
      {open && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 id="nuovo-cliente-titolo" className="m-0 font-display text-xl font-bold">Nuovo cliente</h2>
            <button type="button" aria-label="Chiudi" className="icon-btn" onClick={onClose}>×</button>
          </div>
          <ClientForm
            id="nuovo-cliente"
            initial={{ ...emptyClient, ...initial }}
            submitLabel="Crea cliente"
            pending={pending}
            onCancel={onClose}
            onSubmit={(v) => run(() => createClient(v), (r) => r.data && onCreated(r.data.id))}
          />
        </div>
      )}
    </dialog>
  );
}

/** Scelta del cliente dall'anagrafica, con il pulsante per crearne uno nuovo senza lasciare la pagina. */
export function ClientPicker({
  id,
  clients,
  value,
  disabled,
  prefill,
  select,
}: {
  id: string;
  clients: ClientDTO[];
  value: string | null;
  disabled?: boolean;
  prefill?: Partial<ClientData>;
  select: (clienteId: string | null) => Promise<ActionResult>;
}) {
  const { run, pending } = useRun();
  const [open, setOpen] = useState(false);
  const sorted = [...clients].sort((a, b) => clientLabel(a).localeCompare(clientLabel(b), "it"));
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-1">
        <label htmlFor={`cliente-${id}`} className="label">Cliente</label>
        <select
          id={`cliente-${id}`}
          value={value ?? ""}
          disabled={disabled || pending}
          onChange={(e) => run(() => select(e.target.value || null))}
          className="field h-11 text-sm"
        >
          <option value="">— scegli dall&apos;anagrafica —</option>
          {sorted.map((c) => <option key={c.id} value={c.id}>{clientLabel(c)}</option>)}
        </select>
      </div>
      {!disabled && <button type="button" disabled={pending} className="btn-a-light" onClick={() => setOpen(true)}>+ Nuovo cliente</button>}
      <NewClientDialog
        open={open}
        initial={prefill}
        onClose={() => setOpen(false)}
        onCreated={(newId) => {
          setOpen(false);
          run(() => select(newId));
        }}
      />
    </div>
  );
}
