import { CASE, MOBILI } from "../data/negozio";
import { ART_CASA, NOMI, PERCHE, UMORE_INIZIALE } from "../data/testi";
import { SOGLIA_CITTA, SOGLIA_UOVA, dnaDiverso, type DNA } from "../pet/dna";
import { generaIndole, type Indole } from "./carattere";
import { mobile, prezzo, prossimaCasa, vestito } from "./economia";
import { preparaMattina } from "./giornata";
import { cambiaRelazione, nuovaRelazione } from "./relazioni";
import { hash, intero, limita, mescola, rng, scegli } from "./rng";
import { riempi } from "./testo";
import { ABILITA, ASSI, type Abilita, type Cambiamento, type Pelosetto, type StatoAbilita, type Stato } from "./tipi";

export const VERSIONE = 2;
export const MAX_VISITATORI = 5;
export const N_COMPAGNI = 11;

export interface Uovo {
  dna: DNA;
  indole: Indole;
  nome: string;
  movimento: "dondola" | "saltella" | "trema";
}

/** Tre uova: aspetto chiaramente diverso e indizi su assi diversi. */
export function generaUova(seme: number): Uovo[] {
  const r = rng(seme, "uova");
  const assi = mescola(r, ASSI);
  const nomi = mescola(r, NOMI);
  const movimenti = mescola(r, ["dondola", "saltella", "trema"] as const);
  const dna: DNA[] = [];
  return [0, 1, 2].map((i) => {
    const d = dnaDiverso(hash(seme, "uovo", i), dna, SOGLIA_UOVA);
    dna.push(d);
    return { dna: d, indole: generaIndole(rng(seme, "indole", i), { asse: assi[i]!, alto: r() < 0.5 }), nome: nomi[i]!, movimento: movimenti[i]! };
  });
}

const abilitaVuote = (): Record<Abilita, StatoAbilita> =>
  Object.fromEntries(ABILITA.map((a) => [a, { livello: 0, exp: 0, insegnata: false }])) as Record<Abilita, StatoAbilita>;

export const LUNGHEZZA_NOME = { min: 2, max: 14 };
/** Pulisce un nome: solo testo semplice, spazi singoli, 2-14 caratteri. Restituisce null se non va bene. */
export function pulisciNome(n: string): string | null {
  const s = n.normalize("NFC").replace(/[\p{C}\u2028\u2029]/gu, "").replace(/\s+/g, " ").trim();
  const l = [...s].length;
  return l >= LUNGHEZZA_NOME.min && l <= LUNGHEZZA_NOME.max ? s : null;
}

export function nuovaPartita(seme: number, uovo: number, nome?: string): Stato {
  const uova = generaUova(seme);
  const u = uova[uovo]!;
  const io: Pelosetto = {
    id: "io", nome: (nome && pulisciNome(nome)) || u.nome, dna: u.dna, carattere: { ...u.indole.carattere }, tratti: u.indole.tratti,
    abilita: abilitaVuote(), talenti: u.indole.talenti, difficili: u.indole.difficili,
  };
  const r = rng(seme, "compagni");
  const nomi = mescola(r, NOMI.filter((n) => n !== io.nome && !uova.some((x) => x.nome === n)));
  const dna: DNA[] = [io.dna];
  const compagni: Pelosetto[] = [];
  for (let i = 0; i < N_COMPAGNI; i++) {
    const d = dnaDiverso(hash(seme, "compagno", i), dna, SOGLIA_CITTA);
    dna.push(d);
    const ind = generaIndole(r);
    const abilita = abilitaVuote();
    for (const a of ABILITA) abilita[a].livello = ind.talenti.includes(a) ? intero(r, 2, 4) : ind.difficili.includes(a) ? 0 : intero(r, 0, 2);
    // I compagni hanno già una storia: caratteri un po' più marcati.
    for (const a of ASSI) ind.carattere[a] = limita(Math.round(50 + (ind.carattere[a] - 50) * 1.6), 5, 95);
    compagni.push({ id: `c${i + 1}`, nome: nomi[i]!, dna: d, carattere: ind.carattere, tratti: ind.tratti, abilita, talenti: ind.talenti, difficili: ind.difficili });
  }
  const s: Stato = {
    versione: VERSIONE, seme, giorno: 1, fase: "mattina", io,
    umore: { tipo: "felice", valore: 20, giorni: 1, perche: UMORE_INIZIALE },
    energia: 85, monete: 14, reputazione: 50,
    casa: { livello: 0, arredi: [], magazzino: [], prossimoUid: 1, porta: "campanello", ospiti: [], suona: null },
    visite: {},
    guardaroba: [], indossa: [], compagni,
    relazioni: Object.fromEntries(compagni.map((c) => [c.id, nuovaRelazione()])),
    obiettivi: [], giornata: null, ricordi: [], opere: [], usati: {}, storia: [], tutorial: 0,
    trama: null, trameFatte: [], finali: [],
  };
  preparaMattina(s);
  return s;
}

/** Il negozio è aperto quando il pelosetto è a casa: al mattino e alla sera. */
export const negozioAperto = (s: Stato) => s.fase === "mattina" || s.fase === "sera";

function registra(s: Stato, c: Omit<Cambiamento, "slot">) {
  if (s.giornata && c.da !== c.a) s.giornata.cambiamenti.push({ ...c, slot: 9 });
}

function spendi(s: Stato, costo: number, perche: string): boolean {
  if (!negozioAperto(s) || s.monete < costo) return false;
  registra(s, { tipo: "monete", da: s.monete, a: s.monete - costo, perche });
  s.monete -= costo;
  return true;
}

export function costruisciCasa(s: Stato): boolean {
  const c = prossimaCasa(s);
  if (!c || c.manca) return false;
  const perche = riempi(PERCHE.casa, { casa: ART_CASA[c.livello] });
  if (!spendi(s, c.monete, perche)) return false;
  registra(s, { tipo: "casa", da: s.casa.livello, a: c.livello, perche });
  s.casa.livello = c.livello;
  s.umore = { tipo: "orgoglioso", valore: limita(s.umore.valore + 25, -100, 100), giorni: 1, perche };
  return true;
}

export function compraVestito(s: Stato, id: string): boolean {
  const v = vestito(id);
  if (!v || s.guardaroba.includes(id) || !spendi(s, prezzo(s, v.prezzo), riempi(PERCHE.acquisto, { cosa: v.nome }))) return false;
  s.guardaroba.push(id);
  if (s.io.tratti.includes("vanitoso")) s.umore.valore = limita(s.umore.valore + 15, -100, 100);
  indossa(s, id);
  return true;
}

/** Mette o toglie un vestito. Uno solo per ogni posto. */
export function indossa(s: Stato, id: string): void {
  const v = vestito(id);
  if (!v || !s.guardaroba.includes(id)) return;
  if (s.indossa.includes(id)) s.indossa = s.indossa.filter((x) => x !== id);
  else s.indossa = [...s.indossa.filter((x) => vestito(x)!.posto !== v.posto), id];
}

export function compraMobile(s: Stato, id: string): boolean {
  const m = mobile(id);
  if (!m || m.casa > s.casa.livello || !spendi(s, prezzo(s, m.prezzo), riempi(PERCHE.acquisto, { cosa: m.nome }))) return false;
  s.casa.magazzino.push(id);
  return true;
}

export function postoLibero(s: Stato, tipo: string, x: number, y: number, tranne = -1): boolean {
  const m = mobile(tipo)!;
  const lato = CASE[s.casa.livello]!.lato;
  if (x < 0 || y < 0 || x + m.w > lato || y + m.d > lato) return false;
  return !s.casa.arredi.some((a) => {
    if (a.uid === tranne) return false;
    const n = mobile(a.tipo)!;
    return !!n.piatto === !!m.piatto && x < a.x + n.w && a.x < x + m.w && y < a.y + n.d && a.y < y + m.d;
  });
}

export function posaMobile(s: Stato, tipo: string, x: number, y: number): boolean {
  const i = s.casa.magazzino.indexOf(tipo);
  if (i < 0 || !postoLibero(s, tipo, x, y)) return false;
  s.casa.magazzino.splice(i, 1);
  s.casa.arredi.push({ uid: s.casa.prossimoUid++, tipo, x, y });
  return true;
}

/** Il posto più sensato: i tappeti al centro, il resto lungo le pareti e poi sparso. */
export function primoPosto(s: Stato, tipo: string): { x: number; y: number } | null {
  const lato = CASE[s.casa.livello]!.lato, m = mobile(tipo)!;
  const voto = (x: number, y: number) => {
    if (m.piatto) return Math.abs(x + m.w / 2 - lato / 2) + Math.abs(y + m.d / 2 - lato / 2);
    if (x === 0 || y === 0) return x + y + (m.w > m.d === (x === 0) ? 1 : 0);
    return 20 + ((x + y) % 2) * 10 + x + y;
  };
  let meglio: { x: number; y: number } | null = null, v = Infinity;
  for (let y = 0; y < lato; y++) for (let x = 0; x < lato; x++) if (postoLibero(s, tipo, x, y) && voto(x, y) < v) [meglio, v] = [{ x, y }, voto(x, y)];
  return meglio;
}

export function spostaMobile(s: Stato, uid: number, x: number, y: number): boolean {
  const a = s.casa.arredi.find((k) => k.uid === uid);
  if (!a || !postoLibero(s, a.tipo, x, y, uid)) return false;
  a.x = x;
  a.y = y;
  return true;
}

export function riponiMobile(s: Stato, uid: number): void {
  const i = s.casa.arredi.findIndex((k) => k.uid === uid);
  if (i >= 0) s.casa.magazzino.push(s.casa.arredi.splice(i, 1)[0]!.tipo);
}

/** Alla fama piacciono le opere: anche la vendita risente della reputazione. */
export const valoreOpera = (s: Stato, id: string) => {
  const o = s.opere.find((x) => x.id === id);
  return o ? Math.round(o.valore * (1 + ((s.reputazione - 50) / 50) * 0.15)) : 0;
};

export function vendiOpera(s: Stato, id: string): boolean {
  const o = s.opere.find((x) => x.id === id);
  if (!o || o.stato !== "tenuta" || !negozioAperto(s)) return false;
  const v = valoreOpera(s, id);
  registra(s, { tipo: "monete", da: s.monete, a: s.monete + v, perche: riempi(PERCHE.operaVenduta, { opera: o.nome }) });
  s.monete += v;
  o.stato = "venduta";
  return true;
}

export function regalaOpera(s: Stato, id: string, a: string): boolean {
  const o = s.opere.find((x) => x.id === id);
  const rel = s.relazioni[a];
  if (!o || o.stato !== "tenuta" || !rel?.incontrato || !negozioAperto(s)) return false;
  const perche = riempi(PERCHE.operaRegalata, { opera: o.nome });
  const da = rel.punti;
  cambiaRelazione(s, a, 8 + o.livello * 2, perche, perche + ".");
  rel.ultimoContatto = s.giorno;
  registra(s, { tipo: "relazione", chi: a, da, a: rel.punti, perche });
  o.stato = "regalata";
  return true;
}

export function aggiungiVisitatore(s: Stato, p: Omit<Pelosetto, "id">): "ok" | "pieno" | "doppio" | "in-giro" {
  if (!negozioAperto(s)) return "in-giro";
  const v = s.compagni.filter((c) => c.visitatore);
  if (v.length >= MAX_VISITATORI) return "pieno";
  if ([s.io, ...v].some((c) => c.dna.seme === p.dna.seme && c.nome === p.nome)) return "doppio";
  let n = 1;
  while (s.relazioni[`v${n}`]) n++;
  const id = `v${n}`;
  s.compagni.push({ ...p, id, visitatore: true });
  s.relazioni[id] = nuovaRelazione();
  return "ok";
}

export function rimuoviVisitatore(s: Stato, id: string): boolean {
  if (!negozioAperto(s) || !s.compagni.some((c) => c.id === id && c.visitatore)) return false;
  s.compagni = s.compagni.filter((c) => c.id !== id);
  delete s.relazioni[id];
  delete s.visite[id];
  s.casa.ospiti = s.casa.ospiti.filter((x) => x !== id);
  if (s.casa.suona === id) s.casa.suona = null;
  // Gli obiettivi di oggi potrebbero riguardarlo.
  if (s.fase === "mattina") preparaMattina(s);
  return true;
}

export const nomeCasuale = (seme: number) => scegli(rng("nome", seme), NOMI);
export const mobiliDisponibili = (s: Stato) => MOBILI.filter((m) => m.casa <= s.casa.livello);
