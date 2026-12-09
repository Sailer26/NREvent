import type { Metadata } from "next";
import { Suspense } from "react";
import { getPublicArticles } from "@/lib/catalog";
import { categoryLabel } from "@/lib/categories";
import { QuoteForm } from "./QuoteForm";

export const metadata: Metadata = { title: "Richiesta preventivo" };

async function QuoteData() {
  const rows = await getPublicArticles();
  return <QuoteForm articles={rows.map((a) => ({ id: a.id, nome: a.nome, categoria: categoryLabel(a.categoria) }))} />;
}

export default function PreventivoPage() {
  return (
    <>
      <section className="bg-ink text-white">
        <div className="container-site flex flex-col gap-5 py-[72px]">
          <span className="eyebrow text-gold">Richiesta preventivo</span>
          <h1 className="m-0 max-w-[800px] font-display text-[clamp(32px,4.2vw,52px)] leading-[1.08] font-bold tracking-[-0.015em]">Raccontaci il tuo evento.</h1>
          <p className="m-0 max-w-[640px] text-[17px] leading-relaxed text-ink-soft">
            Compila il modulo: ti rispondiamo con un preventivo dettagliato. La richiesta non è vincolante.
          </p>
        </div>
      </section>
      <section>
        <div className="container-site pt-14 pb-24">
          <Suspense fallback={<p className="text-sm text-muted">Caricamento…</p>}>
            <QuoteData />
          </Suspense>
        </div>
      </section>
    </>
  );
}
