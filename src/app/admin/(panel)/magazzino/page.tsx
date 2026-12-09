import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { StockView, type StockItem } from "./StockView";

export const metadata: Metadata = { title: "Magazzino" };

type Spec = { etichetta: string; valore: string };

export default async function MagazzinoPage({ searchParams }: PageProps<"/admin/magazzino">) {
  await requireUser();
  const sp = await searchParams;
  const rows = await db.articolo.findMany({
    orderBy: [{ categoria: "asc" }, { codice: "asc" }],
    include: { movimenti: { orderBy: { createdAt: "desc" }, take: 6 } },
  });
  const items: StockItem[] = rows.map((a) => ({
    id: a.id,
    codice: a.codice,
    slug: a.slug,
    nome: a.nome,
    categoria: a.categoria,
    descrizione: a.descrizione,
    dettaglio: a.dettaglio,
    specifiche: ((Array.isArray(a.specifiche) ? a.specifiche : []) as Spec[]).map((s) => `${s.etichetta}: ${s.valore}`).join("\n"),
    prezzoGiorno: a.prezzoGiorno,
    posizione: a.posizione,
    pubblico: a.pubblico,
    immagini: a.immagini,
    tot: a.quantitaTotale,
    out: a.fuoriSede,
    rep: a.inRiparazione,
    movimenti: a.movimenti.map((m) => ({ id: m.id, tipo: m.tipo, quantita: m.quantita, nota: m.nota, utente: m.utente, at: m.createdAt.toISOString() })),
  }));
  return <StockView items={items} initialId={typeof sp.id === "string" ? sp.id : undefined} />;
}
