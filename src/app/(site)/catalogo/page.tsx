import type { Metadata } from "next";
import { Suspense } from "react";
import { CartLink } from "@/components/site/CartLink";
import { getPublicArticles } from "@/lib/catalog";
import { getPublicCategories } from "@/lib/categories";
import { mediaUrl } from "@/lib/media";
import { CatalogBrowser } from "./CatalogBrowser";

export const metadata: Metadata = { title: "Catalogo noleggio" };

async function CatalogData() {
  const [rows, cats] = await Promise.all([getPublicArticles(), getPublicCategories()]);
  const articles = rows.map((a) => ({
    id: a.id,
    slug: a.slug,
    nome: a.nome,
    descrizione: a.descrizione,
    cat: a.categoria.slug,
    catLabel: a.categoria.nome,
    foto: a.immagini[0] ? mediaUrl(a.immagini[0], true) : null,
  }));
  return <CatalogBrowser articles={articles} categories={cats.map((c) => ({ key: c.slug, label: c.nome }))} />;
}

export default function CatalogoPage() {
  return (
    <>
      <section className="bg-ink text-white">
        <div className="container-site flex flex-wrap items-end justify-between gap-8 py-[72px]">
          <div className="flex max-w-[700px] flex-col gap-5">
            <span className="eyebrow text-gold">Catalogo noleggio</span>
            <h1 className="m-0 font-display text-[clamp(32px,4.2vw,52px)] leading-[1.08] font-bold tracking-[-0.015em]">
              Attrezzature professionali, pronte per il tuo evento.
            </h1>
            <p className="m-0 text-[17px] leading-relaxed text-ink-soft">
              Seleziona gli articoli che ti interessano e invia la richiesta. Nessun pagamento online: ti rispondiamo con un preventivo.
            </p>
          </div>
          <CartLink />
        </div>
      </section>
      <section>
        <div className="container-site pt-14 pb-24">
          <Suspense fallback={<p className="text-sm text-muted">Caricamento del catalogo…</p>}>
            <CatalogData />
          </Suspense>
        </div>
      </section>
    </>
  );
}
