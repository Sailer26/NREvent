/** Verifica che nessuna risposta educativa sia sempre la migliore: stesso caso, tre futuri. */
import { MOMENTI } from "../data/momenti";
import { rispondi } from "./giornata";
import { giocaGiorno } from "./strategie";
import { nuovaPartita } from "./partita";
import { scegliObiettivo } from "./giornata";
import { intero, rng } from "./rng";
import { ABILITA, type Stato } from "./tipi";

/** Un giudizio complessivo e volutamente equilibrato su come sta andando. */
export function punteggio(s: Stato): number {
  const rel = Object.values(s.relazioni).reduce((a, r) => a + r.punti, 0);
  const ab = ABILITA.reduce((a, k) => a + s.io.abilita[k].livello * 20 + s.io.abilita[k].exp * 0.5, 0);
  return rel * 0.35 + ab * 0.5 + (s.monete + [0, 60, 240, 690, 1690][s.casa.livello]!) * 0.5 + s.reputazione * 1.2 + s.umore.valore * 0.35 + s.energia * 0.25;
}

export function vincitePerRisposta(partite: number, giorni: number, seme0 = 1, dopo = 6): Record<string, { vittorie: number[] }> {
  const out: Record<string, { vittorie: number[] }> = {};
  for (let i = 0; i < partite; i++) {
    const r = rng(seme0 + i, "confronto");
    const s = nuovaPartita(seme0 + i, intero(r, 0, 2));
    while (s.giorno <= giorni) {
      scegliObiettivo(s, intero(r, 0, 2));
      const m = s.giornata!.momento!;
      const originali = MOMENTI.find((x) => x.id === m.id)!.risposte;
      // Un caso ogni tre basta e tiene veloce il controllo.
      if ((s.giorno + i) % 3 === 0) {
        const punti = m.risposte.map((_, k) => {
          let tot = 0;
          const c = structuredClone({ ...s, ricordi: [] }) as Stato;
          rispondi(c, k);
          const rr = rng(seme0 + i, s.giorno, "futuro");
          tot += punteggio(c);
          for (let g = 0; g < dopo; g++) giocaGiorno(c, "casuale", rr);
          return tot * 0.3 + punteggio(c);
        });
        const vince = punti.indexOf(Math.max(...punti));
        const quale = originali.findIndex((x) => x.asse === m.risposte[vince]!.asse && x.delta === m.risposte[vince]!.delta && x.stile === m.risposte[vince]!.stile);
        (out[m.id] ??= { vittorie: [0, 0, 0] }).vittorie[quale]!++;
      }
      giocaGiorno(s, "casuale", r);
    }
  }
  return out;
}
