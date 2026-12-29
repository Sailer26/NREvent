"use client";

import { useState } from "react";

export type PickCategory = { id: string; nome: string };
export type PickArticle = { id: string; label: string; categoriaId: string };

/** Prima la categoria, poi gli articoli di quella categoria. `onChange` riceve l'articolo scelto ("" se nessuno). */
export function CategoryArticleSelect({
  id,
  categories,
  articles,
  value,
  onChange,
}: {
  id: string;
  categories: PickCategory[];
  articles: PickArticle[];
  value: string;
  onChange: (articoloId: string) => void;
}) {
  // Solo le categorie con articoli sceglibili.
  const cats = categories.filter((c) => articles.some((a) => a.categoriaId === c.id));
  const [cat, setCat] = useState(() => articles.find((a) => a.id === value)?.categoriaId ?? cats[0]?.id ?? "");
  const catId = cats.some((c) => c.id === cat) ? cat : (cats[0]?.id ?? "");
  const list = articles.filter((a) => a.categoriaId === catId);
  const current = list.some((a) => a.id === value) ? value : "";

  if (cats.length === 0) return <span className="self-center text-sm text-muted">Nessun articolo disponibile.</span>;
  return (
    <>
      <label className="sr-only" htmlFor={`${id}-cat`}>Categoria</label>
      <select
        id={`${id}-cat`}
        value={catId}
        onChange={(e) => {
          setCat(e.target.value);
          onChange("");
        }}
        className="field h-11 w-auto min-w-0 flex-[1_1_150px] text-sm"
      >
        {cats.map((c) => <option key={c.id} value={c.id}>{c.nome} ({articles.filter((a) => a.categoriaId === c.id).length})</option>)}
      </select>
      <label className="sr-only" htmlFor={`${id}-art`}>Articolo</label>
      <select id={`${id}-art`} value={current} onChange={(e) => onChange(e.target.value)} className="field h-11 min-w-0 flex-[2_1_200px] text-sm">
        <option value="">— scegli l&apos;articolo —</option>
        {list.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
      </select>
    </>
  );
}
