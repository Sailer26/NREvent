import "server-only";
import { acceptedBookings } from "@/lib/availability";
import { peakUsage } from "@/lib/availability-core";
import { db } from "@/lib/db";

export type Conflict = { articoloId: string; nome: string; richiesti: number; liberi: number };

/**
 * Articoli del preventivo che superano i pezzi liberi nelle sue date
 * (contando gli altri preventivi accettati, non questo).
 */
export async function quoteConflicts(preventivoId: string): Promise<{ conflicts: Conflict[]; needs: Map<string, number>; liberi: Map<string, number> } | null> {
  const q = await db.preventivo.findUnique({
    where: { id: preventivoId },
    select: {
      dataInizio: true,
      dataFine: true,
      righe: { select: { articoloId: true, quantita: true, kit: { select: { righe: { select: { articoloId: true, quantita: true } } } } } },
    },
  });
  if (!q) return null;
  const needs = new Map<string, number>();
  for (const r of q.righe) {
    if (r.articoloId) needs.set(r.articoloId, (needs.get(r.articoloId) ?? 0) + r.quantita);
    for (const kr of r.kit?.righe ?? []) needs.set(kr.articoloId, (needs.get(kr.articoloId) ?? 0) + r.quantita * kr.quantita);
  }
  const liberi = new Map<string, number>();
  if (!q.dataInizio || needs.size === 0) return { conflicts: [], needs, liberi };
  const ids = [...needs.keys()];
  const da = q.dataInizio;
  const a = q.dataFine ?? da;
  const [articoli, bookings] = await Promise.all([
    db.articolo.findMany({ where: { id: { in: ids } }, select: { id: true, nome: true, quantitaTotale: true, inRiparazione: true } }),
    acceptedBookings(ids, da, a, preventivoId),
  ]);
  const peak = peakUsage(bookings, da, a);
  const conflicts: Conflict[] = [];
  for (const art of articoli) {
    const free = Math.max(0, art.quantitaTotale - art.inRiparazione - (peak.get(art.id) ?? 0));
    liberi.set(art.id, free);
    const need = needs.get(art.id) ?? 0;
    if (need > free) conflicts.push({ articoloId: art.id, nome: art.nome, richiesti: need, liberi: free });
  }
  return { conflicts, needs, liberi };
}
