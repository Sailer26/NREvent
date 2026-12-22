/** Giocatori automatici per la simulazione e i test. */
import { giornoDopo, rispondi, scegliObiettivo } from "./giornata";
import { costruisciCasa, nuovaPartita, vendiOpera } from "./partita";
import { prossimaCasa } from "./economia";
import { capitoloOggi, scegliTrama } from "./trame";
import { intero, rng, type Rng } from "./rng";
import type { RispostaMomento, Stato } from "./tipi";

export type Strategia = "casuale" | "tenera" | "dura" | "severo" | "dolce" | "libero";

export function rispostaPer(strategia: Strategia, risposte: RispostaMomento[], r: Rng): number {
  const migliore = (f: (x: RispostaMomento) => number) =>
    risposte.map((x, i) => [f(x), i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0]![1];
  const tenerezza = (x: RispostaMomento) => (x.asse === "gentile" ? 3 : x.asse === "socievole" ? 2 : x.asse === "sereno" ? 1 : 0.2) * x.delta + (x.relazione ?? 0) * 0.3;
  switch (strategia) {
    case "casuale": return intero(r, 0, risposte.length - 1);
    case "tenera": return migliore(tenerezza);
    case "dura": return migliore((x) => -tenerezza(x));
    default: return migliore((x) => (x.stile === strategia ? 1 : 0));
  }
}

export function giocaGiorno(s: Stato, strategia: Strategia, r: Rng): void {
  if (s.fase === "mattina") {
    // Un giocatore normale: di solito a caso, ma un occhio alla prossima casa.
    const casa = prossimaCasa(s);
    let i = intero(r, 0, 2);
    if (casa?.manca && r() < 0.5) {
      const utile = s.obiettivi.findIndex((o) => (casa.manca === "costruzione" ? o.luogo === "officina" : o.prova.tipo === "lavoro"));
      if (utile >= 0) i = utile;
    }
    if (capitoloOggi(s)) scegliTrama(s, strategia === "tenera" ? 1 : strategia === "dura" ? 0 : intero(r, 0, 1));
    scegliObiettivo(s, i);
  }
  if (s.fase === "momento") rispondi(s, rispostaPer(strategia, s.giornata!.momento!.risposte, r));
  for (const o of s.opere) if (o.stato === "tenuta" && r() < 0.5) vendiOpera(s, o.id);
  costruisciCasa(s);
  giornoDopo(s);
}

export function gioca(seme: number, giorni: number, strategia: Strategia, ogniGiorno?: (s: Stato) => void): Stato {
  const r = rng(seme, "giocatore");
  const s = nuovaPartita(seme, intero(r, 0, 2));
  while (s.giorno <= giorni) {
    giocaGiorno(s, strategia, r);
    ogniGiorno?.(s);
  }
  return s;
}
