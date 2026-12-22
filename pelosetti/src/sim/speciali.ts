import { GIORNI_SPECIALI, type GiornoSpeciale } from "../data/speciali";
import { intero, mescola, rng } from "./rng";
import type { LuogoId, Stato } from "./tipi";

const PRIMO = 5;
const calendari = new Map<number, { fino: number; giorni: Map<number, GiornoSpeciale> }>();

/** Il calendario dipende solo dal seme: uno speciale ogni 2-3 giorni, tutti diversi prima di ricominciare. */
export function specialeDel(seme: number, giorno: number): GiornoSpeciale | null {
  let c = calendari.get(seme);
  if (!c || c.fino < giorno) {
    const r = rng(seme, "calendario");
    const giorni = new Map<number, GiornoSpeciale>();
    let g = PRIMO, ultimo = "";
    while (g <= giorno + 60) {
      const mazzo = mescola(r, GIORNI_SPECIALI);
      if (mazzo[0]!.id === ultimo) mazzo.push(mazzo.shift()!);
      for (const x of mazzo) {
        giorni.set(g, x);
        g += intero(r, 2, 3);
      }
      ultimo = mazzo.at(-1)!.id;
    }
    if (calendari.size > 50) calendari.clear();
    calendari.set(seme, (c = { fino: giorno + 60, giorni }));
  }
  return c.giorni.get(giorno) ?? null;
}
export const specialeOggi = (s: Pick<Stato, "seme" | "giorno">) => specialeDel(s.seme, s.giorno);
export const chiuso = (s: Pick<Stato, "seme" | "giorno">, l: LuogoId) => !!specialeOggi(s)?.chiusi?.includes(l);
