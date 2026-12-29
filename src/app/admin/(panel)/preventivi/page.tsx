import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { toDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { totals } from "@/lib/money";
import { currentRate, getSettings } from "@/lib/settings";
import { QuotesView, type QuoteDTO } from "./QuotesView";

export const metadata: Metadata = { title: "Preventivi" };

export default async function PreventiviPage({ searchParams }: PageProps<"/admin/preventivi">) {
  await requireUser();
  const sp = await searchParams;
  const [quotes, articoli, kits, ditta, clienti, categorie] = await Promise.all([
    db.preventivo.findMany({
      orderBy: { createdAt: "desc" },
      include: { righe: { orderBy: { ordine: "asc" } }, fatture: { select: { id: true, codice: true } } },
    }),
    db.articolo.findMany({ orderBy: [{ categoria: { ordine: "asc" } }, { ordine: "asc" }], select: { id: true, nome: true, codice: true, prezzoGiorno: true, categoriaId: true } }),
    db.kit.findMany({ orderBy: { nome: "asc" }, include: { righe: { include: { articolo: { select: { prezzoGiorno: true } } } } } }),
    getSettings(),
    db.cliente.findMany({ omit: { createdAt: true, updatedAt: true } }),
    db.categoria.findMany({ orderBy: { ordine: "asc" }, select: { id: true, nome: true } }),
  ]);
  const rate = currentRate(ditta);

  const data: QuoteDTO[] = quotes.map((q) => ({
    id: q.id,
    codice: q.codice,
    stato: q.stato,
    clienteId: q.clienteId,
    nome: q.nome,
    azienda: q.azienda ?? "",
    email: q.email,
    telefono: q.telefono ?? "",
    tipoEvento: q.tipoEvento,
    luogo: q.luogo ?? "",
    persone: q.persone ?? "",
    da: q.dataInizio ? toDay(q.dataInizio) : "",
    a: q.dataFine ? toDay(q.dataFine) : "",
    giorni: q.giorni,
    servizi: q.servizi,
    note: q.note,
    createdAt: q.createdAt.toISOString(),
    fattura: q.fatture[0] ?? null,
    righe: q.righe.map((r) => ({
      id: r.id,
      descrizione: r.descrizione,
      articoloId: r.articoloId,
      kitId: r.kitId,
      quantita: r.quantita,
      giorni: r.giorni,
      prezzoUnit: r.prezzoUnit,
      forfait: r.forfait,
      scontoBp: r.scontoBp,
    })),
    ivaBp: q.ivaBp ?? rate,
    scontoBp: q.scontoBp,
    scontoFisso: q.scontoFisso,
    totals: totals(q.righe, q.ivaBp ?? rate, q),
  }));

  return (
    <QuotesView
      quotes={data}
      initialId={typeof sp.id === "string" ? sp.id : undefined}
      articoli={articoli}
      categorie={categorie}
      clienti={clienti}
      kits={kits.map((k) => ({
        id: k.id,
        nome: k.nome,
        prezzo: k.prezzoKit ?? k.righe.reduce((s, r) => s + r.quantita * r.articolo.prezzoGiorno, 0),
        articoloIds: k.righe.map((r) => r.articoloId),
      }))}
    />
  );
}
