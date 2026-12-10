"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader, ToastProvider, useRun } from "@/components/admin/ui";
import { createCategory, deleteCategory, moveCategory, updateCategory } from "./actions";

export type CategoryDTO = { id: string; nome: string; slug: string; prefisso: string; descrizione: string; pubblica: boolean; articoli: number };
type Values = { nome: string; prefisso: string; descrizione: string; pubblica: boolean };

export function CategoriesView(props: { categories: CategoryDTO[] }) {
  return (
    <ToastProvider>
      <Categories {...props} />
    </ToastProvider>
  );
}

function Categories({ categories }: { categories: CategoryDTO[] }) {
  return (
    <>
      <PageHeader title="Categorie del magazzino" subtitle="Nomi, ordine e visibilità sul sito">
        <Link href="/admin/magazzino" className="btn-a-light">Torna al magazzino</Link>
      </PageHeader>
      <p className="m-0 max-w-[760px] text-sm leading-relaxed text-muted">
        L&apos;ordine vale per il catalogo, la home, i filtri e gli elenchi. Le categorie non visibili (es. cavi e accessori) restano nel
        magazzino ma non compaiono sul sito, con i loro articoli. Il prefisso serve per i codici dei nuovi articoli (AUD-001): cambiarlo non
        rinomina gli articoli già creati.
      </p>
      <div className="flex flex-col gap-4">
        {categories.map((c, i) => (
          <CategoryRow key={`${c.id}-${c.nome}-${c.prefisso}-${c.descrizione}-${c.pubblica}`} c={c} first={i === 0} last={i === categories.length - 1} />
        ))}
        <NewCategory />
      </div>
    </>
  );
}

function Fields({ id, v, setV }: { id: string; v: Values; setV: (v: Values) => void }) {
  return (
    <div className="flex flex-wrap gap-3">
      <div className="flex min-w-[180px] flex-[2_1_200px] flex-col gap-1">
        <label htmlFor={`${id}-nome`} className="label">Nome</label>
        <input id={`${id}-nome`} required maxLength={60} value={v.nome} onChange={(e) => setV({ ...v, nome: e.target.value })} className="field h-11 text-sm" />
      </div>
      <div className="flex w-28 flex-col gap-1">
        <label htmlFor={`${id}-pre`} className="label">Prefisso codici</label>
        <input id={`${id}-pre`} required maxLength={5} value={v.prefisso} onChange={(e) => setV({ ...v, prefisso: e.target.value.toUpperCase() })} placeholder="AUD" className="field h-11 text-sm uppercase" />
      </div>
      <div className="flex min-w-[220px] flex-[3_1_280px] flex-col gap-1">
        <label htmlFor={`${id}-desc`} className="label">Descrizione in home (facoltativa)</label>
        <input id={`${id}-desc`} maxLength={200} value={v.descrizione} onChange={(e) => setV({ ...v, descrizione: e.target.value })} placeholder="Casse, mixer, microfoni…" className="field h-11 text-sm" />
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-2.5 self-end text-sm">
        <input type="checkbox" checked={v.pubblica} onChange={(e) => setV({ ...v, pubblica: e.target.checked })} className="h-5 w-5 accent-[#C9A94A]" />
        Visibile sul sito
      </label>
    </div>
  );
}

function CategoryRow({ c, first, last }: { c: CategoryDTO; first: boolean; last: boolean }) {
  const { run, pending } = useRun();
  const [v, setV] = useState<Values>({ nome: c.nome, prefisso: c.prefisso, descrizione: c.descrizione, pubblica: c.pubblica });
  const dirty = v.nome !== c.nome || v.prefisso !== c.prefisso || v.descrizione !== c.descrizione || v.pubblica !== c.pubblica;
  return (
    <form
      className="panel flex flex-col gap-3 p-5"
      aria-label={`Categoria ${c.nome}`}
      onSubmit={(e) => {
        e.preventDefault();
        run(() => updateCategory(c.id, v));
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex flex-col gap-0.5">
          <span className="font-display text-lg font-bold">{c.nome}</span>
          <span className="text-xs text-muted">
            {c.articoli} {c.articoli === 1 ? "articolo" : "articoli"} · {c.pubblica ? <>sul sito: /catalogo?categoria={c.slug}</> : "non visibile sul sito"}
          </span>
        </span>
        <span className="flex gap-1">
          <button type="button" aria-label={`Sposta su ${c.nome}`} disabled={pending || first} className="icon-btn" onClick={() => run(() => moveCategory(c.id, -1))}>↑</button>
          <button type="button" aria-label={`Sposta giù ${c.nome}`} disabled={pending || last} className="icon-btn" onClick={() => run(() => moveCategory(c.id, 1))}>↓</button>
        </span>
      </div>
      <Fields id={c.id} v={v} setV={setV} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending || !dirty} className="btn-a-gold">Salva</button>
        <button
          type="button"
          disabled={pending}
          className="btn-a-light text-err"
          title={c.articoli > 0 ? "Sposta prima gli articoli in un'altra categoria" : undefined}
          onClick={() => window.confirm(`Eliminare la categoria ${c.nome}?`) && run(() => deleteCategory(c.id))}
        >
          Elimina
        </button>
      </div>
    </form>
  );
}

function NewCategory() {
  const { run, pending } = useRun();
  const empty: Values = { nome: "", prefisso: "", descrizione: "", pubblica: true };
  const [v, setV] = useState<Values>(empty);
  return (
    <form
      className="flex flex-col gap-3 border border-dashed border-line-strong p-5"
      aria-label="Nuova categoria"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => createCategory(v), () => setV(empty));
      }}
    >
      <span className="text-xs font-semibold tracking-[0.1em] text-muted uppercase">Nuova categoria</span>
      <Fields id="nuova" v={v} setV={setV} />
      <button type="submit" disabled={pending} className="btn-a-dark self-start">Aggiungi categoria</button>
    </form>
  );
}
