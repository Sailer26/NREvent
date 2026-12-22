import { CASE } from "../data/negozio";
import { ABILITA, ASSI, type Stato } from "./tipi";

/** Controlla che nessun valore sia uscito dai limiti. Restituisce l'elenco dei problemi. */
export function problemi(s: Stato): string[] {
  const p: string[] = [];
  const entro = (n: string, v: number, a: number, b: number) => {
    if (!Number.isFinite(v) || v < a || v > b) p.push(`${n} = ${v}, atteso tra ${a} e ${b}`);
  };
  for (const c of [s.io, ...s.compagni]) {
    for (const a of ASSI) entro(`${c.nome}.${a}`, c.carattere[a], 0, 100);
    for (const a of ABILITA) {
      entro(`${c.nome}.${a}`, c.abilita[a].livello, 0, 10);
      entro(`${c.nome}.${a}.exp`, c.abilita[a].exp, 0, 140);
    }
  }
  for (const [id, r] of Object.entries(s.relazioni)) {
    entro(`relazione ${id}`, r.punti, -100, 100);
    entro(`episodi ${id}`, r.episodi.length, 0, 5);
  }
  entro("monete", s.monete, 0, 1e6);
  entro("reputazione", s.reputazione, 0, 100);
  entro("umore", s.umore.valore, -100, 100);
  entro("energia", s.energia, 0, 100);
  entro("casa", s.casa.livello, 0, CASE.length - 1);
  const testi = [...(s.giornata?.eventi ?? []).flatMap((e) => [e.testo, e.dice]), ...s.obiettivi.flatMap((o) => [o.testo, o.motivo]),
    ...(s.giornata?.momento ? [s.giornata.momento.domanda, ...s.giornata.momento.risposte.flatMap((r) => [r.testo, r.reazione])] : []),
    ...(s.giornata?.cambiamenti ?? []).map((c) => c.perche)];
  for (const t of testi) if (/[{}]|undefined|NaN/.test(t)) p.push(`testo non riempito: ${t}`);
  return p;
}
