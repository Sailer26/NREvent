/** Guidare il pelosetto: gli spostamenti restano nella giornata, così si salvano e si riprendono. */
import { NOME_LUOGO } from "../data/testi";
import type { Giornata, LuogoId, Stato } from "../sim/tipi";
import { CASETTE, isolatoDi, lunghezza, percorso, PORTE, posti, vicinoA, type Punto } from "./mappa";
import { CASA_MIA, creaOrario, PASSO_LIBERO, type Orario } from "./orario";

export const indicePorta = (s: Stato, id: string) => s.compagni.findIndex((c) => c.id === id) % PORTE.length;
/** Chi abita in una casetta. I visitatori possono dividere la stessa. */
export const inquilini = (s: Stato, casetta: number) => s.compagni.filter((_, i) => i % PORTE.length === casetta);

/** Comincia a camminare verso un punto. Restituisce il secondo d'arrivo. */
export function vaiVerso(g: Giornata, o: Orario, t: number, verso: Punto): number {
  const l = g.libera!, io = o.figura("io", t), da: Punto = [io.x, io.y], a = vicinoA(verso);
  // Il passato non serve più: basta l'ultima mossa.
  l.mosse = [{ da, a, t0: t }];
  return t + lunghezza(percorso(da, a)) / PASSO_LIBERO;
}

/** Dà un orario alle tappe appena nate e, se la giornata è chiusa, lo riporta a casa. */
export function sistemaTappe(s: Stato, t: number): void {
  const g = s.giornata!, l = g.libera!;
  // La prima tappa nuova succede dov'è già; quelle decise da lui hanno bisogno di un tragitto.
  for (let i = l.inizi.length; i < g.tappe.length; i++) {
    if (l.fine) {
      const o = creaOrario(s, g), prima = Math.max(t, o.fineTappa.at(-1) ?? 0), io = o.figura("io", prima), da: Punto = [io.x, io.y], a = posti(g.tappe[i]!)[0]!;
      l.mosse = [...l.mosse, { da, a, t0: prima }];
      l.inizi.push(prima + lunghezza(percorso(da, a)) / PASSO_LIBERO);
    } else l.inizi.push(t);
  }
  if (s.fase === "sera" && l.rientro === null) {
    const o = creaOrario(s, g), prima = Math.max(t, o.fineTappa.at(-1) ?? 0), io = o.figura("io", prima);
    l.mosse = [...l.mosse, { da: [io.x, io.y], a: CASA_MIA, t0: prima }];
    l.rientro = prima;
  }
}

export interface Vicino {
  luogo: LuogoId | null;
  compagni: string[];
  casetta: number | null;
}
/** Cosa c'è a portata di zampa. */
export function intorno(s: Stato, o: Orario, t: number): Vicino {
  const io = o.figura("io", t), d = (p: readonly [number, number]) => Math.hypot(p[0] - io.x, p[1] - io.y);
  const luogo = (Object.keys(NOME_LUOGO) as LuogoId[]).find((l) => {
    const b = isolatoDi(l);
    // Piazza e campo sono aperti: basta esserci dentro.
    if (l === "piazza" || l === "campo") return io.x > b.x && io.x < b.x + 5 && io.y > b.y && io.y < b.y + 5;
    return d(posti(l)[0]!) < 1.7;
  }) ?? null;
  const compagni = s.compagni.map((c) => ({ id: c.id, f: o.figura(c.id, t) })).filter((c) => !c.f.dentro && c.f.passo === null && d([c.f.x, c.f.y]) < 1.9)
    .sort((a, b) => d([a.f.x, a.f.y]) - d([b.f.x, b.f.y])).map((c) => c.id);
  const casetta = PORTE.findIndex((p, i) => i < CASETTE.length && d(p) < 1.3);
  return { luogo, compagni, casetta: casetta < 0 ? null : casetta };
}
