// Calcolo puro della disponibilità (senza database), testato in availability-core.test.ts.

const DAY_MS = 86_400_000;
export const MAX_RANGE_DAYS = 400;

export type Booking = { articoloId: string; quantita: number; da: Date; a: Date };

/** Picco giornaliero di pezzi impegnati per articolo nell'intervallo [da, a]. */
export function peakUsage(bookings: Booking[], da: Date, a: Date): Map<string, number> {
  const peak = new Map<string, number>();
  const byArticle = new Map<string, Booking[]>();
  for (const b of bookings) byArticle.set(b.articoloId, [...(byArticle.get(b.articoloId) ?? []), b]);
  const end = Math.min(a.getTime(), da.getTime() + (MAX_RANGE_DAYS - 1) * DAY_MS);
  for (const [id, list] of byArticle) {
    let max = 0;
    for (let day = da.getTime(); day <= end; day += DAY_MS) {
      let used = 0;
      for (const b of list) if (b.da.getTime() <= day && day <= b.a.getTime()) used += b.quantita;
      if (used > max) max = used;
    }
    peak.set(id, max);
  }
  return peak;
}
