/** Giocatori automatici per la simulazione e i test. */
import { suonaCampanello } from "./case";
import { faiQui, faiVisita, finisciLibera, giornoDopo, impedimento, incontraQui, iniziaLibera, presenzeInCasa, rispondi, rispondiPorta, scegliObiettivo, turniLiberi } from "./giornata";
import { costruisciCasa, nuovaPartita, vendiOpera } from "./partita";
import { prossimaCasa } from "./economia";
import { capitoloOggi, scegliTrama } from "./trame";
import { intero, rng, scegli, type Rng } from "./rng";
import { LUOGHI, type RispostaMomento, type Stato } from "./tipi";

export type Strategia = "vagabonda" | "casuale" | "tenera" | "dura" | "severo" | "dolce" | "libero";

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

function vaga(s: Stato, r: Rng) {
  for (let k = 0; k < 12 && s.fase === "libera"; k++) {
    const luogo = scegli(r, LUOGHI), c = scegli(r, s.compagni), q = r();
    if (q < 0.5) {
      if (!impedimento(s, luogo)) faiQui(s, luogo);
    } else if (turniLiberi(s) <= 0) continue;
    else if (q < 0.7) {
      const dove = s.giornata!.programma[c.id]![s.giornata!.tappe.length];
      if (dove && dove !== "casa") incontraQui(s, c.id);
    } else if (presenzeInCasa(s)[c.id] && suonaCampanello(s, c.id) === "entra" && !s.visite[c.id]!.fatta) faiVisita(s, c.id, s.monete < 3 ? 1 : intero(r, 0, 2), 0);
  }
  if (s.fase === "libera") finisciLibera(s);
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
    // Chi gira a caso fa un giorno libero su due, a zonzo tra posti, incontri e case.
    if (strategia === "vagabonda" && r() < 0.5) {
      iniziaLibera(s, [15, 17]);
      vaga(s, r);
    } else scegliObiettivo(s, i);
  }
  if (s.fase === "momento") rispondi(s, rispostaPer(strategia, s.giornata!.momento!.risposte, r));
  if (s.fase === "libera") vaga(s, r);
  if (s.fase === "momento") rispondi(s, intero(r, 0, 2));
  if (s.casa.suona) rispondiPorta(s, r() < 0.7);
  if (strategia === "vagabonda") s.casa.porta = scegli(r, ["aperta", "campanello", "chiusa"] as const);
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
