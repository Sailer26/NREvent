/** Case, porte, ospiti e quanto spazio c'è davvero per camminarci dentro. */
import { CASE } from "../data/negozio";
import type { Porta } from "../data/visite";
import { mobile } from "./economia";
import { hash, limita, prob, rng } from "./rng";
import type { Arredo, Pelosetto, Programma, Stato } from "./tipi";

/** Quanti pelosetti ci stanno, padrone compreso. */
export const postiCasa = (livello: number) => CASE[livello]!.posti;

/** Anche i compagni migliorano casa col tempo. */
export const livelloDi = (s: Pick<Stato, "giorno">, c: Pelosetto) => Math.min(4, 1 + (c.dna.seme % 2) + (s.giorno >= 14 ? 1 : 0) + (s.giorno >= 26 ? 1 : 0));

/** La porta dipende dal carattere, dal rapporto con lui e un po' dal giorno. */
export function portaDelCompagno(s: Stato, c: Pelosetto): Porta {
  const v = c.carattere.socievole + s.relazioni[c.id]!.punti * 0.4 + (hash(s.seme, s.giorno, c.id, "porta") % 30) - 15;
  return v > 78 ? "aperta" : v < 24 ? "chiusa" : "campanello";
}

/**
 * Chi è in casa di chi in una tappa. "casa" nel programma vuol dire casa propria,
 * ma ogni tanto si va da un altro, se c'è posto.
 */
export function inCasa(s: Stato, programma: Programma, tappa: number): Record<string, string[]> {
  const casalinghi = s.compagni.filter((c) => programma[c.id]?.[tappa] === "casa");
  const fuori: Record<string, string[]> = {};
  const ospite = (c: Pelosetto) => casalinghi.length > 1 && hash(s.seme, s.giorno, tappa, c.id, "ospite") % 3 === 0;
  const padroni = casalinghi.filter((c) => !ospite(c));
  for (const c of padroni) fuori[c.id] = [c.id];
  for (const c of casalinghi.filter(ospite)) {
    // Un posto resta sempre libero per chi suona.
    const liberi = padroni.filter((p) => fuori[p.id]!.length < postiCasa(livelloDi(s, p)) - 1);
    const p = liberi[hash(s.giorno, c.id) % (liberi.length || 1)];
    if (p) fuori[p.id]!.push(c.id);
    else fuori[c.id] = [c.id];
  }
  return fuori;
}

/** La sera sono tutti a casa propria. */
export const inCasaLaSera = (s: Stato): Record<string, string[]> => Object.fromEntries(s.compagni.map((c) => [c.id, [c.id]]));

/** Da 5 a 95. */
export function probabilitaEntra(s: Stato, c: Pelosetto): number {
  const r = s.relazioni[c.id]!;
  return limita(38 + r.punti * 0.7 + (c.carattere.socievole - 50) * 0.5 + (c.carattere.gentile - 50) * 0.25 - (s.giorno - r.ultimoLitigio <= 2 ? 25 : 0) - (c.tratti.includes("brontolone") ? 10 : 0), 5, 95);
}

export type Risposta = "entra" | "rifiuta" | "chiusa";
/** Una sola risposta al giorno per casa: suonare dieci volte non aiuta. */
export function suonaCampanello(s: Stato, id: string): Risposta {
  const gia = s.visite[id];
  if (gia?.giorno === s.giorno) return gia.risposta;
  const c = s.compagni.find((x) => x.id === id)!;
  const porta = portaDelCompagno(s, c);
  const risposta: Risposta = porta === "chiusa" ? "chiusa" : porta === "aperta" || prob(rng(s.seme, s.giorno, "campanello", id), probabilitaEntra(s, c)) ? "entra" : "rifiuta";
  s.visite[id] = { giorno: s.giorno, risposta, fatta: false };
  return risposta;
}

// ───── Camminare in casa

/** Tappeti, cuscini e palle si attraversano. Il resto fa da barriera. */
export const siPassa = (tipo: string) => {
  const m = mobile(tipo)!;
  return !!m.piatto || !!m.passa;
};
export function cellaLibera(livello: number, arredi: readonly Arredo[], x: number, y: number): boolean {
  const L = CASE[livello]!.lato;
  return x >= 0 && y >= 0 && x < L && y < L && !arredi.some((a) => {
    const m = mobile(a.tipo)!;
    return !siPassa(a.tipo) && x >= a.x && x < a.x + m.w && y >= a.y && y < a.y + m.d;
  });
}
export type Cella = [x: number, y: number];
/** Strada più breve tra le caselle libere, partenza esclusa. null se i mobili la bloccano. */
export function stradaInCasa(livello: number, arredi: readonly Arredo[], da: Cella, a: Cella): Cella[] | null {
  const k = (c: Cella) => `${c[0]},${c[1]}`;
  if (!cellaLibera(livello, arredi, ...a)) return null;
  const prima = new Map<string, Cella | null>([[k(da), null]]);
  const coda: Cella[] = [da];
  for (const c of coda) {
    if (c[0] === a[0] && c[1] === a[1]) {
      const via: Cella[] = [];
      for (let q: Cella | null = c; q && prima.get(k(q)) !== null; q = prima.get(k(q))!) via.unshift(q);
      return via;
    }
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const n: Cella = [c[0] + dx, c[1] + dy];
      if (!prima.has(k(n)) && cellaLibera(livello, arredi, ...n)) {
        prima.set(k(n), c);
        coda.push(n);
      }
    }
  }
  return null;
}
