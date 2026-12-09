import "server-only";
import { db } from "@/lib/db";
import { eachDay } from "@/lib/dates";

export type Availability = { totale: number; liberi: number };

const MAX_RANGE_DAYS = 400;

/**
 * Pezzi liberi per ogni articolo nell'intervallo [da, a] (giorni compresi).
 * liberi = totale − in riparazione − picco giornaliero dei pezzi impegnati da preventivi ACCETTATI.
 * Si conta il picco del giorno peggiore, non la somma sull'intervallo: due noleggi in giorni
 * diversi possono usare gli stessi pezzi.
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

  const [articoli, righe] = await Promise.all([
    db.articolo.findMany({
      where: { id: { in: articoloIds } },
      select: { id: true, quantitaTotale: true, inRiparazione: true },
    }),
    db.riga.findMany({
      where: {
        articoloId: { in: articoloIds },
        preventivo: {
          stato: "ACCETTATO",
          id: opts.escludiPreventivoId ? { not: opts.escludiPreventivoId } : undefined,
          dataInizio: { not: null, lte: a },
          OR: [{ dataFine: { gte: da } }, { dataFine: null, dataInizio: { gte: da } }],
        },
      },
      select: { articoloId: true, quantita: true, preventivo: { select: { dataInizio: true, dataFine: true } } },
    }),
  ]);

  const days = eachDay(da, a).slice(0, MAX_RANGE_DAYS).map((d) => d.getTime());
  for (const art of articoli) {
    const mine = righe.filter((r) => r.articoloId === art.id);
    let peak = 0;
    for (const day of days) {
      let used = 0;
      for (const r of mine) {
        const s = r.preventivo.dataInizio!.getTime();
        const e = (r.preventivo.dataFine ?? r.preventivo.dataInizio!).getTime();
        if (s <= day && day <= e) used += r.quantita;
      }
      if (used > peak) peak = used;
    }
    const totale = Math.max(0, art.quantitaTotale - art.inRiparazione);
    result.set(art.id, { totale, liberi: Math.max(0, totale - peak) });
  }
  return result;
}
