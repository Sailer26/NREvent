import "server-only";
import { db } from "@/lib/db";

/** Contenuto dei kit come elenco puntato per i documenti: "Mixer" o "2× Casse". */
export async function kitContents(kitIds: (string | null)[]): Promise<Map<string, string[]>> {
  const ids = [...new Set(kitIds.filter((k): k is string => !!k))];
  if (ids.length === 0) return new Map();
  const righe = await db.kitRiga.findMany({
    where: { kitId: { in: ids } },
    include: { articolo: { select: { nome: true } } },
    orderBy: { articolo: { nome: "asc" } },
  });
  const out = new Map<string, string[]>();
  for (const r of righe) {
    const voce = r.quantita > 1 ? `${r.quantita}× ${r.articolo.nome}` : r.articolo.nome;
    out.set(r.kitId, [...(out.get(r.kitId) ?? []), voce]);
  }
  return out;
}
