import { limita, type Rng, prob } from "./rng";
import type { Abilita, Asse, LuogoId, Pelosetto } from "./tipi";

export const LUOGO_DI: Record<Abilita, LuogoId> = {
  studio: "scuola", cucina: "ristorante", costruzione: "officina", orto: "orto", musica: "teatro", sport: "campo",
};
export const ABILITA_DI: Partial<Record<LuogoId, Abilita>> = {
  scuola: "studio", ristorante: "cucina", officina: "costruzione", orto: "orto", teatro: "musica", campo: "sport",
};

/** Quanto conta ogni asse per ciascuna abilità (somma dei valori assoluti = 1). */
const PESI: Record<Abilita, Partial<Record<Asse, number>>> = {
  studio: { diligente: 0.7, curioso: 0.3 },
  cucina: { curioso: 0.5, sereno: 0.5 },
  costruzione: { diligente: 0.7, curioso: -0.3 },
  orto: { sereno: 0.6, diligente: 0.4 },
  musica: { socievole: 0.6, curioso: 0.4 },
  sport: { socievole: 0.4, diligente: 0.3, curioso: 0.3 },
};

/** Da -10 a +10 punti percentuali. */
export function bonusCarattere(p: Pelosetto, a: Abilita): number {
  let b = 0;
  for (const [asse, w] of Object.entries(PESI[a]) as [Asse, number][]) b += ((p.carattere[asse] - 50) / 50) * 10 * w * 1.6;
  if (p.tratti.includes("competitivo") && a === "sport") b += 5;
  if (p.tratti.includes("goloso") && a === "cucina") b += 4;
  if (p.tratti.includes("distratto") && a === "studio") b -= 5;
  // L'ansioso si prepara meglio.
  if (p.carattere.sereno < 35 && (a === "studio" || a === "musica")) b += 5;
  return limita(b, -10, 10);
}

/** Base 25%, +7% per livello, ±10% carattere, ±5% umore. Limiti 10-95. */
export function probabilitaRiuscita(p: Pelosetto, a: Abilita, umore: number): number {
  return limita(25 + 7 * p.abilita[a].livello + bonusCarattere(p, a) + limita(umore / 20, -5, 5), 10, 95);
}

export const servono = (livello: number) => 20 + 12 * livello;

/** Aggiunge esperienza. Nelle abilità difficili oltre il 5 si va solo con un maestro. */
export function impara(p: Pelosetto, a: Abilita, riuscito: boolean): { da: number; a: number; bloccato: boolean } {
  const s = p.abilita[a];
  const da = s.livello;
  s.exp += (riuscito ? 10 : 6) * (p.talenti.includes(a) ? 1.5 : p.difficili.includes(a) ? 0.6 : 1);
  let bloccato = false;
  while (s.livello < 10 && s.exp >= servono(s.livello)) {
    if (s.livello >= 5 && p.difficili.includes(a) && !s.insegnata) {
      s.exp = servono(s.livello);
      bloccato = true;
      break;
    }
    s.exp -= servono(s.livello);
    s.livello++;
  }
  if (s.livello >= 10) s.exp = 0;
  s.exp = Math.round(s.exp * 10) / 10;
  return { da, a: s.livello, bloccato };
}

export const tenta = (r: Rng, p: Pelosetto, a: Abilita, umore: number) => prob(r, probabilitaRiuscita(p, a, umore));
