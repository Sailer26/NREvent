import { hash, limita } from "./rng";
import type { Pelosetto, Relazione, Stato, Tratto } from "./tipi";

export type StatoRel = "nemico" | "antipatico" | "conoscente" | "amico" | "migliore" | "ignoto";

export function statoRelazione(r: Relazione): StatoRel {
  if (!r.incontrato) return "ignoto";
  const p = r.punti;
  return p < -50 ? "nemico" : p < -15 ? "antipatico" : p < 25 ? "conoscente" : p < 65 ? "amico" : "migliore";
}

export const nuovaRelazione = (): Relazione => ({
  punti: 0, incontrato: false, oggi: 0, motivo: "", episodi: [], ultimoContatto: 0, ultimoLitigio: -99,
});

const COPPIE: [Tratto, Tratto, number][] = [
  ["competitivo", "competitivo", -10], ["testardo", "testardo", -10], ["brontolone", "brontolone", 9], ["generoso", "goloso", 10],
  ["leale", "leale", 10], ["leale", "bugiardo", -10], ["romantico", "romantico", 9], ["vanitoso", "vanitoso", -8],
  ["vanitoso", "generoso", 7], ["geloso", "vanitoso", -7], ["distratto", "leale", 8], ["distratto", "competitivo", -6],
  ["permaloso", "brontolone", -9], ["romantico", "permaloso", 5], ["bugiardo", "goloso", 5], ["goloso", "goloso", 7],
];

/** Affinità di partenza, circa -40..+40. In parte è "a pelle": due opposti possono piacersi. */
export function affinita(a: Pelosetto, b: Pelosetto): number {
  const c = a.carattere, d = b.carattere;
  let s = 12 - Math.abs(c.sereno - d.sereno) * 0.15 - Math.abs(c.diligente - d.diligente) * 0.12;
  s += (c.gentile - 50) * 0.35 + (d.gentile - 50) * 0.25;
  // Un timido e un socievole si completano.
  s += ((c.socievole - 50) * (d.socievole - 50) < 0 ? 5 : 0) + (c.socievole - 50) * 0.1;
  s += (c.curioso - 50) * (d.curioso - 50) * 0.006;
  for (const [x, y, v] of COPPIE)
    if ((a.tratti.includes(x) && b.tratti.includes(y)) || (a.tratti.includes(y) && b.tratti.includes(x))) s += v;
  s += (hash("pelle", Math.min(a.dna.seme, b.dna.seme), Math.max(a.dna.seme, b.dna.seme)) % 31) - 15;
  return limita(s, -40, 40);
}

export function cambiaRelazione(s: Stato, id: string, delta: number, motivo: string, testo: string): number {
  const r = s.relazioni[id]!;
  const prima = r.punti;
  r.punti = limita(Math.round(r.punti + delta), -100, 100);
  const vero = r.punti - prima;
  r.oggi += vero;
  r.motivo = motivo;
  r.episodi.unshift({ giorno: s.giorno, testo, delta: vero });
  r.episodi.length = Math.min(5, r.episodi.length);
  return vero;
}

/** Un amico trascurato si raffredda di 1-3 punti al giorno, mai sotto "conoscente". */
export function raffredda(s: Stato, id: string): { delta: number; giorni: number } | null {
  const r = s.relazioni[id]!;
  const giorni = s.giorno - r.ultimoContatto;
  if (!r.incontrato || r.punti < 25 || giorni < 3) return null;
  let d = giorni >= 6 ? 3 : giorni >= 4 ? 2 : 1;
  if (s.io.tratti.includes("leale")) {
    if (giorni % 2) return null;
    d = 1;
  }
  return { delta: -d, giorni };
}

export const amici = (s: Stato) => s.compagni.filter((c) => s.relazioni[c.id]!.incontrato && s.relazioni[c.id]!.punti >= 25);
