import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { KitsView, type KitDTO } from "./KitsView";

export const metadata: Metadata = { title: "Kit di noleggio" };

export default async function KitPage({ searchParams }: PageProps<"/admin/kit">) {
  await requireUser();
  const sp = await searchParams;
  const [kits, articoli, preventivi, categorie] = await Promise.all([
    db.kit.findMany({ orderBy: { nome: "asc" }, include: { righe: { include: { articolo: true }, orderBy: { articolo: { codice: "asc" } } } } }),
    db.articolo.findMany({ orderBy: [{ categoria: { ordine: "asc" } }, { nome: "asc" }], select: { id: true, nome: true, codice: true, prezzoGiorno: true, categoriaId: true } }),
    db.preventivo.findMany({
      where: { stato: { in: ["RICHIESTA", "BOZZA", "INVIATO"] } },
      orderBy: { createdAt: "desc" },
      select: { id: true, codice: true, nome: true, azienda: true },
    }),
    db.categoria.findMany({ orderBy: { ordine: "asc" }, select: { id: true, nome: true } }),
  ]);
  const dto: KitDTO[] = kits.map((k) => ({
    id: k.id,
    nome: k.nome,
    descrizione: k.descrizione,
    prezzoKit: k.prezzoKit,
    righe: k.righe.map((r) => ({
      articoloId: r.articoloId,
      nome: r.articolo.nome,
      quantita: r.quantita,
      prezzo: r.articolo.prezzoGiorno,
      liberi: r.articolo.quantitaTotale - r.articolo.inRiparazione - r.articolo.fuoriSede,
    })),
  }));
  return (
    <KitsView
      kits={dto}
      articoli={articoli}
      categorie={categorie}
      preventivi={preventivi.map((p) => ({ id: p.id, label: `${p.codice} · ${p.azienda || p.nome || "senza cliente"}` }))}
      initialId={typeof sp.id === "string" ? sp.id : undefined}
    />
  );
}
