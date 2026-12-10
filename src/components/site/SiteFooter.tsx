import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getPublicCategories } from "@/lib/categories";
import { site } from "@/lib/site";

const footHead = "font-display text-xs font-bold tracking-[0.2em] text-white uppercase";
const footLink = "text-sm text-ink-muted no-underline hover:text-white";

async function FooterCategories() {
  const cats = await getPublicCategories();
  return cats.map((c) => (
    <Link key={c.id} href={`/catalogo?categoria=${c.slug}`} className={footLink}>{c.nome}</Link>
  ));
}

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-ink text-ink-muted">
      <div className="container-site flex flex-wrap gap-12 pt-[72px] pb-10">
        <div className="flex min-w-0 flex-[1.4_1_280px] flex-col gap-5">
          <Image src="/logo-on-dark.png" alt="NR Event Solutions" width={1271} height={382} className="h-14 w-auto self-start" />
          <p className="m-0 max-w-[340px] text-sm leading-relaxed">
            Tecnica, noleggio e allestimenti per eventi in Ticino e in tutta la Svizzera.
          </p>
        </div>
        <div className="flex flex-[1_1_160px] flex-col gap-3">
          <span className={footHead}>Sito</span>
          <Link href="/" className={footLink}>Home</Link>
          <Link href="/chi-siamo" className={footLink}>Chi siamo</Link>
          <Link href="/servizi" className={footLink}>Servizi</Link>
          <Link href="/catalogo" className={footLink}>Catalogo noleggio</Link>
          <Link href="/progetti" className={footLink}>Progetti</Link>
          <Link href="/preventivo" className={footLink}>Richiedi preventivo</Link>
        </div>
        <div className="flex flex-[1_1_200px] flex-col gap-3">
          <span className={footHead}>Noleggio</span>
          <Suspense fallback={<Link href="/catalogo" className={footLink}>Catalogo</Link>}>
            <FooterCategories />
          </Suspense>
        </div>
        <div className="flex flex-[1_1_220px] flex-col gap-3 text-sm">
          <span className={footHead}>Contatti</span>
          <span>{site.address.join(", ")}</span>
          <span>{site.phone}</span>
          <a href={`mailto:${site.email}`} className={footLink}>{site.email}</a>
          <Link href="/contatti" className="text-sm font-semibold text-gold no-underline">Scrivici</Link>
        </div>
      </div>
      <div className="border-t border-panel-line">
        <div className="container-site flex flex-wrap justify-between gap-x-6 gap-y-2 py-5 text-[13px]">
          <span>© {2026} NR Event Solutions. Tutti i diritti riservati.</span>
          <span className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/privacy" className={footLink}>Privacy</Link>
            <Link href="/note-legali" className={footLink}>Note legali</Link>
            <Link href="/admin" className={footLink}>Area riservata</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
