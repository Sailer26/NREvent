import "server-only";
import { db } from "@/lib/db";
import { peakUsage, type Booking } from "@/lib/availability-core";

export type Availability = { totale: number; liberi: number };

/**
 * Pezzi liberi per ogni articolo nell'intervallo [da, a] (giorni compresi).
 * liberi = totale − in riparazione − picco giornaliero dei pezzi impegnati da preventivi ACCETTATI.
 * Le righe kit impegnano i loro articoli (quantità riga × quantità nel kit).
 */
export async function availability(
  articoloIds: string[],
  da: Date,
  a: Date,
  opts: { escludiPreventivoId?: string } = {},
): Promise<Map<string, Availability>> {
  const result = new Map<string, Availability>();
  if (articoloIds.length === 0) return result;
  if (a < da) [da, a] = [a, da];

  const [articoli, bookings] = await Promise.all([
    db.articolo.findMany({
      where: { id: { in: articoloIds } },
      select: { id: true, quantitaTotale: true, inRiparazione: true },
    }),
    acceptedBookings(articoloIds, da, a, opts.escludiPreventivoId),
  ]);

  const peak = peakUsage(bookings, da, a);
  for (const art of articoli) {
    const totale = Math.max(0, art.quantitaTotale - art.inRiparazione);
    result.set(art.id, { totale, liberi: Math.max(0, totale - (peak.get(art.id) ?? 0)) });
  }
  return result;
}

/** Pezzi impegnati dai preventivi accettati che toccano [da, a], kit espansi nei loro articoli. */
export async function acceptedBookings(articoloIds: string[], da: Date, a: Date, escludiPreventivoId?: string): Promise<Booking[]> {
  const righe = await db.riga.findMany({
    where: {
      OR: [{ articoloId: { in: articoloIds } }, { kit: { righe: { some: { articoloId: { in: articoloIds } } } } }],
      preventivo: {
        stato: "ACCETTATO",
        id: escludiPreventivoId ? { not: escludiPreventivoId } : undefined,
        dataInizio: { not: null, lte: a },
        OR: [{ dataFine: { gte: da } }, { dataFine: null, dataInizio: { gte: da } }],
      },
    },
    select: {
      articoloId: true,
      quantita: true,
      kit: { select: { righe: { select: { articoloId: true, quantita: true } } } },
      preventivo: { select: { dataInizio: true, dataFine: true } },
    },
  });
  const wanted = new Set(articoloIds);
  const out: Booking[] = [];
  for (const r of righe) {
    const s = r.preventivo.dataInizio!;
    const e = r.preventivo.dataFine ?? s;
    if (r.articoloId && wanted.has(r.articoloId)) out.push({ articoloId: r.articoloId, quantita: r.quantita, da: s, a: e });
    for (const kr of r.kit?.righe ?? []) {
      if (wanted.has(kr.articoloId)) out.push({ articoloId: kr.articoloId, quantita: r.quantita * kr.quantita, da: s, a: e });
    }
  }
  return out;
}
