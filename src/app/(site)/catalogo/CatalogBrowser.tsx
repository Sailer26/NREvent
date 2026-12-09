"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PhotoPlaceholder } from "@/components/site/blocks";
import { cart, useCart } from "@/lib/cart";
import { publicCategories } from "@/lib/categories";

export type CatalogArticle = { id: string; slug: string; nome: string; descrizione: string; cat: string; catLabel: string; foto?: string | null };

const sideLabel = "font-display text-xs font-bold tracking-[0.2em] text-gold-dark uppercase";

export function CatalogBrowser({ articles }: { articles: CatalogArticle[] }) {
  const params = useSearchParams();
  const initial = params.get("categoria") ?? "tutti";
  const [cat, setCat] = useState(publicCategories.some((c) => c.key === initial) ? initial : "tutti");
  const [q, setQ] = useState("");
  const [sortAz, setSortAz] = useState(false);
  const { items } = useCart();
  const picked = new Set(items.map((i) => i.id));

  const list = useMemo(() => {
    const term = q.toLowerCase().trim();
    const out = articles.filter(
      (a) => (cat === "tutti" || a.cat === cat) && (!term || `${a.nome} ${a.descrizione}`.toLowerCase().includes(term)),
    );
    return sortAz ? [...out].sort((x, y) => x.nome.localeCompare(y.nome, "it")) : out;
  }, [articles, cat, q, sortAz]);

  const cats = [{ key: "tutti", label: "Tutti" }, ...publicCategories];

  return (
    <div className="flex flex-wrap items-start gap-10">
      <aside className="flex max-w-full flex-[0_0_220px] flex-col gap-2 max-md:flex-[1_1_100%]">
        <label htmlFor="q" className={sideLabel}>Cerca</label>
        <input id="q" type="search" value={q} placeholder="Nome articolo" onChange={(e) => setQ(e.target.value)} className="field h-11" />
        <button type="button" onClick={() => setSortAz((s) => !s)} className="mb-3 min-h-11 cursor-pointer rounded-[2px] border border-line-strong bg-white px-3 text-left text-sm">
          {sortAz ? "Ordine: A–Z" : "Ordine: predefinito"}
        </button>
        <span className={`${sideLabel} mb-2`}>Categorie</span>
        <div className="flex flex-col gap-2 max-md:flex-row max-md:flex-wrap" role="group" aria-label="Categorie">
          {cats.map((c) => {
            const on = c.key === cat;
            return (
              <button
                key={c.key}
                type="button"
                aria-pressed={on}
                onClick={() => setCat(c.key)}
                className={`min-h-11 cursor-pointer rounded-[2px] border px-4 text-left text-[15px] font-semibold ${on ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink"}`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex min-w-0 flex-[1_1_600px] flex-col gap-4">
        <span className="text-sm text-muted" aria-live="polite">{list.length} articoli</span>
        {list.length === 0 && (
          <div className="border border-line bg-white p-8 text-[15px] text-muted">Nessun articolo trovato. Prova con un altro termine o categoria.</div>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-6">
          {list.map((a) => {
            const on = picked.has(a.id);
            return (
              <div key={a.id} className="flex min-w-0 flex-col border border-line bg-white">
                <Link href={`/catalogo/${a.slug}`} tabIndex={-1} aria-hidden="true">
                  {a.foto ? (
                    // eslint-disable-next-line @next/next/no-img-element -- miniature già ridimensionate da /media
                    <img src={a.foto} alt="" loading="lazy" className="block h-[180px] w-full bg-paper object-contain" />
                  ) : (
                    <PhotoPlaceholder label="[Foto articolo]" className="h-[180px] p-3" />
                  )}
                </Link>
                <div className="flex flex-1 flex-col gap-2.5 p-5">
                  <span className="text-[11px] font-semibold tracking-[0.2em] text-gold-dark uppercase">{a.catLabel}</span>
                  <Link href={`/catalogo/${a.slug}`} className="font-display text-lg leading-tight font-bold text-ink no-underline hover:underline">
                    {a.nome}
                  </Link>
                  <span className="flex-1 text-sm leading-[1.55] text-muted">{a.descrizione}</span>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => (on ? cart.remove(a.id) : cart.add({ id: a.id, nome: a.nome, categoria: a.catLabel }))}
                    className={`mt-2 min-h-11 cursor-pointer rounded-[2px] border font-display text-[13px] font-bold tracking-[0.08em] text-ink uppercase ${on ? "border-gold bg-gold" : "border-ink bg-white"}`}
                  >
                    {on ? "Aggiunto" : "Aggiungi al preventivo"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
