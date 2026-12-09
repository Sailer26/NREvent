import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPublicArticle, getRelated } from "@/lib/catalog";
import { categoryKey, categoryLabel } from "@/lib/categories";
import { mediaUrl } from "@/lib/media";
import { Gallery } from "./Gallery";
import { ProductActions } from "./ProductActions";

type Spec = { etichetta: string; valore: string };

async function ProductDetail({ slug }: { slug: string }) {
  const a = await getPublicArticle(slug);
  if (!a) notFound();
  const related = await getRelated(a.id, a.categoria);
  const cat = categoryLabel(a.categoria);
  const specs = (Array.isArray(a.specifiche) ? a.specifiche : []) as Spec[];

  return (
    <>
      <title>{`${a.nome} — NR Event Solutions`}</title>
      <section>
        <nav aria-label="Percorso" className="container-site flex flex-wrap gap-2 pt-8 text-sm text-muted">
          <Link href="/catalogo" className="text-muted no-underline hover:underline">Catalogo</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/catalogo?categoria=${categoryKey(a.categoria)}`} className="text-muted no-underline hover:underline">{cat}</Link>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-ink" aria-current="page">{a.nome}</span>
        </nav>
      </section>

      <section>
        <div className="container-site flex flex-wrap items-start gap-14 pt-8 pb-20">
          <div className="min-w-0 flex-[1_1_480px]">
            <Gallery nome={a.nome} foto={a.immagini.map((n) => ({ big: mediaUrl(n), thumb: mediaUrl(n, true) }))} />
          </div>
          <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-7">
            <div className="flex flex-col gap-3.5">
              <span className="text-xs font-semibold tracking-[0.2em] text-gold-dark uppercase">{cat}</span>
              <h1 className="m-0 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.01em] md:text-[40px]">{a.nome}</h1>
              <p className="m-0 text-base leading-[1.7] text-muted">{a.dettaglio || a.descrizione}</p>
            </div>

            {specs.length > 0 && (
              <div className="flex flex-col gap-4 border border-line bg-white p-6">
                <span className="font-display text-xs font-bold tracking-[0.2em] uppercase">Specifiche</span>
                <dl className="m-0 flex flex-col">
                  {specs.map((s, i) => (
                    <div key={i} className={`flex justify-between gap-4 py-3 text-sm ${i < specs.length - 1 ? "border-b border-line" : ""}`}>
                      <dt className="text-muted">{s.etichetta}</dt>
                      <dd className="m-0">{s.valore}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            <ProductActions article={{ id: a.id, nome: a.nome, categoria: cat }} />

            <div className="flex flex-col gap-2.5 border-t border-line pt-6">
              <span className="font-display text-xs font-bold tracking-[0.2em] uppercase">Servizi su richiesta</span>
              <span className="text-sm text-muted">Trasporto · Montaggio · Tecnico in sala · Smontaggio</span>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-line bg-white">
          <div className="container-site flex flex-col gap-8 py-[72px]">
            <h2 className="m-0 font-display text-[28px] font-bold">Spesso richiesti insieme</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((r) => (
                <Link key={r.id} href={`/catalogo/${r.slug}`} className="flex flex-col gap-2 border border-line bg-paper p-6 text-ink no-underline hover:border-gold">
                  <span className="text-[11px] font-semibold tracking-[0.2em] text-gold-dark uppercase">{categoryLabel(r.categoria)}</span>
                  <span className="font-display text-lg font-bold">{r.nome}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

export default function ProdottoPage({ params }: PageProps<"/catalogo/[slug]">) {
  return (
    <Suspense fallback={<div className="container-site py-20 text-sm text-muted">Caricamento…</div>}>
      {params.then(({ slug }) => <ProductDetail slug={slug} />)}
    </Suspense>
  );
}
