/** Il codice amico: una copia compatta di un pelosetto, con versione e controllo degli errori. */
import { validaDNA } from "../pet/dna";
import { hash } from "../sim/rng";
import { pulisciNome } from "../sim/partita";
import { ABILITA, ASSI, TRATTI, type Abilita, type Carattere, type Pelosetto, type StatoAbilita, type Tratto } from "../sim/tipi";

export const VERSIONE_CODICE = 1;
export type ErroreCodice = "vuoto" | "formato" | "versione" | "rovinato" | "contenuto";

const controllo = (s: string) => hash("pelo", s).toString(36).padStart(7, "0");

/** Solo aspetto, nome, carattere e abilità: niente partita, niente amici, nessun dato personale. */
export function creaCodice(p: Pelosetto): string {
  const d = p.dna;
  const dati = [
    p.nome,
    [d.seme, d.forma, d.larghezza, d.altezza, d.colori, d.pelo, d.motivo, d.orecchie, d.testa, d.coda, d.bocca, d.occhi.numero, d.occhi.misura, d.occhi.distanza, d.occhi.colore],
    ASSI.map((a) => Math.round(p.carattere[a])),
    p.tratti.map((t) => TRATTI.indexOf(t)),
    ABILITA.map((a) => p.abilita[a].livello),
    p.talenti.map((a) => ABILITA.indexOf(a)),
    p.difficili.map((a) => ABILITA.indexOf(a)),
  ];
  const byte = new TextEncoder().encode(JSON.stringify(dati));
  const corpo = btoa(String.fromCharCode(...byte)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `PELO${VERSIONE_CODICE}.${corpo}.${controllo(corpo)}`;
}

export function leggiCodice(testo: string): { ok: true; pelosetto: Omit<Pelosetto, "id"> } | { ok: false; errore: ErroreCodice } {
  const no = (errore: ErroreCodice) => ({ ok: false as const, errore });
  // Chi copia dalle chat si porta dietro a capo, spazi e a volte il messaggio intorno.
  if (!testo.trim()) return no("vuoto");
  if (testo.length > 20000) return no("formato");
  const m = /PELO(\d{1,4})\.([\s\S]*)/i.exec(testo);
  if (!m) return no("formato");
  if (Number(m[1]) > VERSIONE_CODICE) return no("versione");
  const c = /^([\w-]+)\.([0-9a-z]{7})/.exec(m[2]!.replace(/\s+/g, ""));
  if (!c || controllo(c[1]!) !== c[2]) return no("rovinato");
  try {
    const grezzo = atob(c[1]!.replace(/-/g, "+").replace(/_/g, "/"));
    const x: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(grezzo, (k) => k.charCodeAt(0))));
    if (!Array.isArray(x) || x.length !== 7) return no("contenuto");
    const [n, d, ca, tr, ab, ta, di] = x as unknown[];
    const nome = typeof n === "string" ? pulisciNome(n) : null;
    const dna = Array.isArray(d) ? validaDNA({
      v: 1, seme: d[0], forma: d[1], larghezza: d[2], altezza: d[3], colori: d[4], pelo: d[5], motivo: d[6], orecchie: d[7], testa: d[8], coda: d[9], bocca: d[10],
      occhi: { numero: d[11], misura: d[12], distanza: d[13], colore: d[14] },
    }) : null;
    const interi = (v: unknown, quanti: number, max: number): v is number[] =>
      Array.isArray(v) && v.length === quanti && v.every((k) => Number.isInteger(k) && (k as number) >= 0 && (k as number) <= max);
    const diversi = (v: number[]) => new Set(v).size === v.length;
    if (!nome || !dna || !interi(ca, ASSI.length, 100) || !interi(tr, 2, TRATTI.length - 1) || !interi(ab, ABILITA.length, 10) ||
      !interi(ta, 2, ABILITA.length - 1) || !interi(di, 2, ABILITA.length - 1) || !diversi(tr) || !diversi([...ta, ...di])) return no("contenuto");
    return { ok: true, pelosetto: {
      nome, dna,
      carattere: Object.fromEntries(ASSI.map((a, i) => [a, ca[i]])) as Carattere,
      tratti: tr.map((i) => TRATTI[i]!) as Tratto[],
      abilita: Object.fromEntries(ABILITA.map((a, i) => [a, { livello: ab[i]!, exp: 0, insegnata: false }])) as Record<Abilita, StatoAbilita>,
      talenti: ta.map((i) => ABILITA[i]!), difficili: di.map((i) => ABILITA[i]!),
    } };
  } catch {
    return no("contenuto");
  }
}
