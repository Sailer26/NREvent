import { EVENTI, SPECIALI, type TestoEvento } from "../data/eventi";
import { ATTIVITA } from "../data/visite";
import { GIORNI_SPECIALI } from "../data/speciali";
import { MOMENTI, type MomentoDef } from "../data/momenti";
import { OBIETTIVI } from "../data/obiettivi";
import { A_LUOGO, NOMI_OPERE, NOME_ABILITA, PERCHE, UMORE_CALMO, UMORE_MISTO } from "../data/testi";
import { ABILITA_DI, impara, probabilitaRiuscita } from "./abilita";
import { spostaAsse } from "./carattere";
import { affinita, amici, cambiaRelazione, raffredda } from "./relazioni";
import { prossimaCasa } from "./economia";
import { inCasa, inCasaLaSera, postiCasa } from "./case";
import { chiuso, specialeOggi } from "./speciali";
import { capitoloOggi, defTrama, preparaTrama, probabilitaTrama, qualeFinale } from "./trame";
import { proponiObiettivi } from "./obiettivi";
import { hash, intero, limita, mescola, prob, rng, scegli, scegliPesato, type Rng } from "./rng";
import { riempi } from "./testo";
import {
  LUOGHI, type Abilita, type Asse, type Cambiamento, type Evento, type Giornata, type LuogoId, type Pelosetto, type Programma,
  type Obiettivo, type RispostaMomento, type Stato, type TipoEvento, type Tratto,
} from "./tipi";

export const TAPPE = 4;
export const SERA = 9;

export const faseCrescita = (giorno: number) => (giorno >= 16 ? 3 : giorno >= 10 ? 2 : giorno >= 5 ? 1 : 0);

const ha = (p: Pelosetto, t: Tratto) => p.tratti.includes(t);
const compagno = (s: Stato, id: string) => s.compagni.find((c) => c.id === id)!;

// ───────────────────────── Abitudini dei compagni

/** I due posti preferiti di un compagno: dipendono da chi è, non dal giorno. */
export function abitudini(c: Pelosetto): [LuogoId, LuogoId] {
  const r = rng("abitudini", c.dna.seme);
  const posti = LUOGHI.filter((l) => l !== "casa");
  const peso = (l: LuogoId) => {
    const a = ABILITA_DI[l];
    return 4 + (a && c.talenti.includes(a) ? 10 : 0) + (l === "piazza" ? c.carattere.socievole / 8 : 0) +
      (l === "ristorante" && ha(c, "goloso") ? 8 : 0) + (l === "supermercato" ? c.carattere.diligente / 14 : 0);
  };
  const primo = scegliPesato(r, posti, peso);
  return [primo, scegliPesato(r, posti.filter((l) => l !== primo), peso)];
}

function programmaDelGiorno(s: Stato): Programma {
  const p: Programma = {};
  for (const c of s.compagni) {
    const r = rng(s.seme, s.giorno, "programma", c.id);
    const [a, b] = abitudini(c);
    const posti = LUOGHI.filter((l) => l !== "casa" && !chiuso(s, l));
    const pesi = specialeOggi(s)?.pesi;
    const tappe: LuogoId[] = [];
    for (let i = 0; i < TAPPE; i++)
      tappe.push(scegliPesato(r, posti.filter((l) => l !== tappe[i - 1]), (l) =>
        (l === a ? 22 : l === b ? 14 : 3) + (l === "scuola" && i === 0 ? 10 : 0) + (l === "piazza" && i === 3 ? 8 : 0) + (pesi?.[l] ?? 0)));
    // Ogni tanto si resta a casa: è lì che si può andare a suonare.
    for (let i = 0; i < TAPPE; i++) if (prob(r, limita(32 - c.carattere.socievole * 0.16, 10, 30))) tappe[i] = "casa";
    p[c.id] = tappe;
  }
  return p;
}

// ───────────────────────── Mattina

export function preparaMattina(s: Stato): void {
  s.fase = "mattina";
  s.giornata = null;
  preparaTrama(s);
  s.obiettivi = proponiObiettivi(s, (c) => abitudini(c)[0]);
}

// ───────────────────────── Strumenti della simulazione

class Scena {
  constructor(readonly s: Stato, readonly g: Giornata, readonly slot: number, readonly r: Rng) {}

  registra(c: Omit<Cambiamento, "slot">) {
    if (c.da !== c.a) this.g.cambiamenti.push({ ...c, slot: this.slot });
  }
  monete(n: number, perche: string) {
    const da = this.s.monete;
    this.s.monete = Math.max(0, da + Math.round(n));
    this.registra({ tipo: "monete", da, a: this.s.monete, perche });
  }
  fama(n: number, perche: string) {
    const da = this.s.reputazione;
    let k = ha(this.s.io, "vanitoso") ? n * 1.4 : n;
    // Agli estremi la fama si muove più piano.
    if ((k > 0 && da > 75) || (k < 0 && da < 25)) k /= 2;
    this.s.reputazione = limita(Math.round((da + k) * 10) / 10, 0, 100);
    this.registra({ tipo: "reputazione", da, a: this.s.reputazione, perche });
  }
  asse(asse: Asse, delta: number, perche: string) {
    const da = this.s.io.carattere[asse];
    const a = (this.s.io.carattere[asse] = spostaAsse(da, delta));
    if (da === a) return;
    this.registra({ tipo: "carattere", chi: asse, da, a, perche });
    this.s.storia.unshift({ tipo: "carattere", chi: asse, da, a, perche, slot: this.slot, giorno: this.s.giorno });
    this.s.storia.length = Math.min(60, this.s.storia.length);
  }
  umore(n: number) {
    const io = this.s.io;
    if (ha(io, "brontolone")) n *= 0.7;
    this.s.umore.valore = limita(Math.round(this.s.umore.valore + n), -100, 100);
  }
  relazione(id: string, delta: number, perche: string, testo: string) {
    const da = this.s.relazioni[id]!.punti;
    cambiaRelazione(this.s, id, delta, perche, testo);
    this.registra({ tipo: "relazione", chi: id, da, a: this.s.relazioni[id]!.punti, perche });
  }
  contatto(id: string) {
    const rel = this.s.relazioni[id]!;
    rel.incontrato = true;
    rel.ultimoContatto = this.s.giorno;
  }

  testo(luogo: LuogoId, tipo: TipoEvento, prima = false): TestoEvento {
    const tutti = EVENTI.filter((e) => e.tipo === tipo && (e.luogo === luogo || e.luogo === "ovunque") &&
      (!e.tratto || ha(this.s.io, e.tratto)) && !!e.prima === (tipo === "amicizia" && prima));
    const eta = (e: TestoEvento) => this.s.giorno - (this.s.usati[e.id] ?? -999);
    const freschi = tutti.filter((e) => eta(e) > 5);
    const scelto = freschi.length
      ? scegliPesato(this.r, freschi, (e) => (e.luogo === luogo ? 2 : 1) * (e.tratto ? 3 : 1))
      : [...tutti].sort((a, b) => eta(b) - eta(a))[0]!;
    this.s.usati[scelto.id] = this.s.giorno;
    return scelto;
  }

  evento(e: Omit<Evento, "id" | "slot">): Evento {
    const nuovo: Evento = { ...e, id: `${this.s.giorno}-${this.g.eventi.length}`, slot: this.slot };
    this.g.eventi.push(nuovo);
    return nuovo;
  }

  /** Crea un evento prendendo il testo dal repertorio. */
  scrivi(luogo: LuogoId, tipo: TipoEvento, importanza: number, extra: { altro?: Pelosetto; prima?: boolean; abilita?: Abilita } = {}): Evento {
    const t = this.testo(luogo, tipo, extra.prima);
    const v = { nome: this.s.io.nome, altro: extra.altro?.nome };
    if (t.monete) this.monete(t.monete, PERCHE.moneta);
    return this.evento({
      luogo, tipo, testo: riempi(t.testo, v), dice: riempi(t.dice, v), azione: t.azione, espressione: t.faccia,
      altri: extra.altro ? [extra.altro.id] : [], importanza: importanza + (t.tratto ? 1 : 0) + this.r() * 2, abilita: extra.abilita,
    });
  }

  /** C'è ancora un modo di raccontarlo che non si è sentito negli ultimi 5 giorni? */
  haVariante(chi: keyof typeof SPECIALI) {
    return SPECIALI[chi].some((_, i) => this.s.giorno - (this.s.usati[`sp-${chi}-${i}`] ?? -99) > 5);
  }

  speciale(chi: keyof typeof SPECIALI, luogo: LuogoId, tipo: TipoEvento, importanza: number, v: Record<string, string | undefined>, altri: string[] = [], abilita?: Abilita): Evento {
    const eta = (i: number) => this.s.giorno - (this.s.usati[`sp-${chi}-${i}`] ?? -99);
    const indici = SPECIALI[chi].map((_, i) => i);
    const freschi = indici.filter((i) => eta(i) > 5);
    const i = freschi.length ? scegli(this.r, freschi) : indici.sort((a, b) => eta(b) - eta(a))[0]!;
    this.s.usati[`sp-${chi}-${i}`] = this.s.giorno;
    const t = SPECIALI[chi][i]!;
    return this.evento({ luogo, tipo, testo: riempi(t.testo, v), dice: riempi(t.dice, v), azione: t.azione, espressione: t.faccia, altri, importanza, abilita });
  }
}

const PESO_UMORE: Record<TipoEvento, number> = { riuscita: 12, disastro: -10, amicizia: 9, litigio: -16, solitudine: -8, pace: 12, sorpresa: 7 };

function senti(z: Scena, tipo: TipoEvento) {
  const io = z.s.io;
  let n = PESO_UMORE[tipo];
  if (ha(io, "romantico") && (tipo === "amicizia" || tipo === "solitudine")) n *= 1.4;
  if (ha(io, "vanitoso") && tipo === "disastro") n *= 1.5;
  // Un timido sta bene anche da solo; un sereno assorbe meglio i colpi.
  if (tipo === "solitudine") n *= limita(io.carattere.socievole / 50, 0.3, 1.8);
  if (n < 0) n *= 1.3 - io.carattere.sereno / 170;
  z.umore(n);
}

// ───────────────────────── Abilità e lavoro

function creaOpera(z: Scena, a: Abilita, luogo: LuogoId) {
  const { s } = z;
  const livello = s.io.abilita[a].livello;
  if (![3, 6, 9].includes(livello) || s.opere.some((o) => o.abilita === a && o.livello === livello)) return;
  const nome = scegli(z.r, NOMI_OPERE[a][livello / 3 - 1]!);
  s.opere.unshift({ id: `${a}-${livello}`, nome, abilita: a, livello, giorno: s.giorno, valore: livello * 12 + 6, stato: "tenuta" });
  z.registra({ tipo: "opera", chi: a, da: 0, a: livello, perche: nome });
  z.speciale("opera", luogo, "riuscita", 11, { opera: nome }, [], a);
}

function esperienza(z: Scena, a: Abilita, ok: boolean, perche: string) {
  const l = impara(z.s.io, a, ok);
  z.registra({ tipo: "abilita", chi: a, da: l.da, a: l.a, perche });
}

function figuraccia(z: Scena, luogo: LuogoId) {
  const { s, r } = z;
  const io = s.io;
  // Il prudente combina guai più piccoli.
  const danno = -1.3 - io.carattere.curioso * 0.014;
  if (ha(io, "bugiardo") && prob(r, 40) && z.haVariante("bugiaCreduta") && z.haVariante("bugiaScoperta")) {
    if (prob(r, 60)) {
      z.speciale("bugiaCreduta", luogo, "sorpresa", 5, {});
      return;
    }
    const e = z.speciale("bugiaScoperta", luogo, "disastro", 7, {});
    z.fama(danno - 2, PERCHE.bugia);
    const noti = s.compagni.filter((c) => s.relazioni[c.id]!.incontrato);
    if (noti.length) z.relazione(scegli(r, noti).id, -4, PERCHE.bugia, e.testo);
    return;
  }
  if (prob(r, 38)) z.fama(danno, riempi(PERCHE.figuraccia, { luogo: A_LUOGO[luogo] }));
}

/** Prova un'abilità. Se "testoFisso" c'è, l'evento lo scrive chi chiama. */
function provaAbilita(z: Scena, a: Abilita, luogo: LuogoId, silenzioso = false): boolean {
  const { s, r } = z;
  const io = s.io;
  const perche = riempi(PERCHE.esperienza, { luogo: A_LUOGO[luogo] });
  let ok = prob(r, probabilitaRiuscita(io, a, s.umore.valore));
  esperienza(z, a, ok, perche);
  let ripreso = false;
  if (!ok && ha(io, "testardo") && prob(r, 50) && z.haVariante("riprova")) {
    s.energia = Math.max(0, s.energia - 6);
    ripreso = ok = prob(r, probabilitaRiuscita(io, a, s.umore.valore));
    esperienza(z, a, ok, perche);
  }
  if (!silenzioso) {
    if (ripreso) z.speciale("riprova", luogo, "riuscita", 7, {}, [], a);
    else z.scrivi(luogo, ok ? "riuscita" : "disastro", ok ? 5 : 6, { abilita: a });
  }
  senti(z, ok ? "riuscita" : "disastro");
  if (ok) {
    if (prob(r, 48 + io.abilita[a].livello * 5)) z.fama(1.5, PERCHE.bravura);
    creaOpera(z, a, luogo);
  } else figuraccia(z, luogo);
  return ok;
}

function lavora(z: Scena, silenzioso = false): boolean {
  const { s, r } = z;
  const ok = prob(r, limita(52 + (s.io.carattere.diligente - 50) * 0.6 - (ha(s.io, "distratto") ? 6 : 0), 15, 92));
  if (!silenzioso) z.scrivi("supermercato", ok ? "riuscita" : "disastro", ok ? 4 : 6);
  const paga = specialeOggi(s)?.paga ?? 1;
  if (ok) z.monete((11 + intero(r, 0, 4) + Math.floor(s.io.carattere.diligente / 25)) * paga, PERCHE.lavoro);
  else {
    z.monete(5 * paga, PERCHE.lavoroMale);
    figuraccia(z, "supermercato");
  }
  senti(z, ok ? "riuscita" : "disastro");
  return ok;
}

// ───────────────────────── Incontri

function litiga(z: Scena, luogo: LuogoId, c: Pelosetto, silenzioso?: Evento) {
  const { s, r } = z;
  z.contatto(c.id);
  s.relazioni[c.id]!.ultimoLitigio = s.giorno;
  const e = silenzioso ?? z.scrivi(luogo, "litigio", 8, { altro: c });
  z.relazione(c.id, -intero(r, 10, 18) + (s.io.carattere.gentile - 50) * 0.1, riempi(PERCHE.litigio, { luogo: A_LUOGO[luogo] }), e.testo);
  if (prob(r, 50)) z.fama(-1.5, PERCHE.scenata);
  senti(z, "litigio");
}

function amicizia(z: Scena, luogo: LuogoId, c: Pelosetto, opz: { scritto?: Evento; premio?: number } = {}) {
  const { s, r } = z;
  const io = s.io;
  const rel = s.relazioni[c.id]!;
  const prima = !rel.incontrato;
  const aff = affinita(io, c);
  z.contatto(c.id);
  const e = opz.scritto ?? z.scrivi(luogo, "amicizia", prima ? 6 : 4, { altro: c, prima });
  let d = prima ? 6 + aff * 0.25 : intero(r, 6, 10) + aff * 0.14;
  if (ha(io, "romantico") || ha(io, "leale")) d += 1.5;
  d += (opz.premio ?? 0) + (specialeOggi(s)?.amicizia ?? 0);
  let perche: string = prima ? PERCHE.primoIncontro : PERCHE.incontro;
  if (e.azione === "regalare") {
    d += 4;
    perche = PERCHE.regalo;
  } else if (!opz.scritto && ha(io, "generoso") && s.monete >= 4 && prob(r, 30)) {
    z.monete(-2, `${PERCHE.regalo}: ${c.nome}`);
    d += 4;
    perche = PERCHE.regalo;
  }
  z.relazione(c.id, d, perche, e.testo);
  senti(z, "amicizia");

  // Un amico più bravo può insegnare qualcosa.
  const a = ABILITA_DI[luogo];
  if (!prima && a && s.relazioni[c.id]!.punti >= 25 && c.abilita[a].livello > io.abilita[a].livello) {
    const serve = io.difficili.includes(a) && !io.abilita[a].insegnata;
    if (prob(r, serve ? 55 : 25)) insegna(z, luogo, c, a);
  }
  // Un amico geloso che assiste alla scena ci resta male.
  const geloso = s.compagni.find((x) => x.id !== c.id && ha(x, "geloso") && s.relazioni[x.id]!.punti >= 30 && luogo !== "casa" && z.g.programma[x.id]![z.slot] === luogo);
  if (geloso && prob(r, 40)) {
    const ev = z.speciale("gelosia", luogo, "litigio", 6, { altro: geloso.nome, terzo: c.nome }, [geloso.id, c.id]);
    z.relazione(geloso.id, -intero(r, 3, 6), riempi(PERCHE.gelosia, { terzo: c.nome }), ev.testo);
  }
}

function insegna(z: Scena, luogo: LuogoId, c: Pelosetto, a: Abilita, scritto?: Evento) {
  z.s.io.abilita[a].insegnata = true;
  const v = { altro: c.nome, abilita: NOME_ABILITA[a] };
  const e = scritto ?? z.speciale("lezione", luogo, "amicizia", 7, v, [c.id], a);
  esperienza(z, a, true, riempi("{altro} gli ha insegnato {abilita}", v));
  z.relazione(c.id, 3, riempi(PERCHE.lezione, { abilita: NOME_ABILITA[a] }), e.testo);
}

function faPace(z: Scena, luogo: LuogoId, c: Pelosetto, scritto?: Evento) {
  z.contatto(c.id);
  z.s.relazioni[c.id]!.ultimoLitigio = -99;
  const e = scritto ?? z.scrivi(luogo, "pace", 8, { altro: c });
  z.relazione(c.id, intero(z.r, 11, 17), PERCHE.pace, e.testo);
  z.fama(1, PERCHE.buonGesto);
  senti(z, "pace");
}

/** Probabilità di litigio, da 3 a 70. */
export function rischioLite(s: Stato, c: Pelosetto, luogo: LuogoId): number {
  const io = s.io;
  let p = 31 - affinita(io, c) * 0.3 - s.relazioni[c.id]!.punti * (s.relazioni[c.id]!.punti < 0 ? 0.35 : 0.1) - (io.carattere.gentile - 50) * 0.5 - (io.carattere.sereno - 50) * 0.12 - s.umore.valore * 0.08;
  const amico = s.relazioni[c.id]!.punti >= 25;
  if (ha(io, "permaloso")) p += 5;
  if (ha(io, "brontolone")) p += 4;
  if (ha(io, "geloso") && amico) p += 8;
  if (ha(io, "bugiardo")) p += 2;
  if (ha(io, "competitivo") && (luogo === "campo" || ha(c, "competitivo"))) p += 6;
  if (ha(c, "permaloso") || ha(c, "brontolone")) p += 3;
  if (ha(io, "leale") && amico) p -= 5;
  return limita(p, 3, 70);
}

function incontra(z: Scena, luogo: LuogoId, c: Pelosetto) {
  const { s, r } = z;
  const io = s.io.carattere;
  const rel = s.relazioni[c.id]!;
  const freddo = rel.incontrato && (rel.punti < -15 || s.giorno - rel.ultimoLitigio <= 4);
  if (freddo && prob(r, limita(24 + (io.gentile - 50) * 0.5 - (ha(s.io, "testardo") ? 9 : 0), 4, 60))) return faPace(z, luogo, c);
  if (rel.punti < 25 && prob(r, limita((52 - io.socievole) * 0.9, 0, 40))) {
    z.scrivi(luogo, "solitudine", 3);
    return senti(z, "solitudine");
  }
  if (prob(r, rischioLite(s, c, luogo))) return litiga(z, luogo, c);
  amicizia(z, luogo, c);
}

// ───────────────────────── Tappe

function presenti(s: Stato, g: Giornata, luogo: LuogoId, slot: number) {
  // "casa", per un compagno, è casa sua.
  return luogo === "casa" ? [] : s.compagni.filter((c) => g.programma[c.id]![slot] === luogo);
}

function scegliLuogo(z: Scena): LuogoId {
  const { s, g, slot, r } = z;
  const io = s.io;
  const c = io.carattere;
  // Il posto della puntata di oggi si tiene per ultimo.
  const storia = capitoloOggi(s)?.cap.luogo;
  const liberi = LUOGHI.filter((l) => !g.tappe.includes(l) && !chiuso(s, l) && l !== storia);
  const pesi = specialeOggi(s)?.pesi;
  if (s.energia < 16 && liberi.includes("casa")) return "casa";
  return scegliPesato(r, liberi, (l) => {
    let p = 8 + (pesi?.[l] ?? 0);
    const a = ABILITA_DI[l];
    if (a) {
      const st = io.abilita[a];
      if (io.talenti.includes(a)) p += 4;
      if (io.difficili.includes(a)) p -= 2;
      p += (c.curioso - 50) * (st.livello === 0 ? 0.12 : -0.03);
      p += bonus(c.diligente, 0.05);
    }
    if (l === "scuola") p += bonus(c.diligente, 0.1);
    if (l === "supermercato") p += bonus(c.diligente, 0.1) + (s.monete < 60 ? 8 : 1);
    if (l === "piazza") p += bonus(c.socievole, 0.2) + 3;
    if (l === "orto") p += bonus(c.sereno, 0.05) - bonus(c.socievole, 0.06);
    if (l === "ristorante" && ha(io, "goloso")) p += 9;
    if (l === "campo" && ha(io, "competitivo")) p += 5;
    if (l === "teatro" && (ha(io, "vanitoso") || ha(io, "romantico"))) p += 4;
    if (l === "officina" && prossimaCasa(s)?.manca === "costruzione") p += 9;
    if (l === "casa") p += -4 - bonus(c.diligente, 0.12) - bonus(c.socievole, 0.08) + Math.max(0, 50 - s.energia) * 0.4 - Math.min(0, s.umore.valore) * 0.08;
    for (const x of presenti(s, g, l, slot)) {
      const rel = s.relazioni[x.id]!;
      if (!rel.incontrato) p += (c.curioso + c.socievole - 100) * 0.02;
      else if (rel.punti >= 25) p += 2 + rel.punti * 0.05;
      else if (rel.punti < -15) p -= 3;
    }
    return Math.max(0.5, p);
  });
}
const bonus = (valore: number, peso: number) => (valore - 50) * peso;

function casa(z: Scena) {
  const { s, r } = z;
  s.energia = limita(s.energia + 22 + s.casa.livello * 3, 0, 100);
  const buoni = amici(s);
  if (buoni.length && prob(r, 30)) return amicizia(z, "casa", scegli(r, buoni));
  if (prob(r, 22)) {
    z.scrivi("casa", "sorpresa", 4);
    return senti(z, "sorpresa");
  }
  if (s.energia < 60 && prob(r, 50)) {
    z.speciale("riposo", "casa", "solitudine", 2, {});
    return z.umore(4);
  }
  z.scrivi("casa", "solitudine", 3);
  senti(z, "solitudine");
}

function sorpresaOInvito(z: Scena, luogo: LuogoId) {
  const { s, r } = z;
  const buoni = s.compagni.filter((c) => s.relazioni[c.id]!.incontrato && s.relazioni[c.id]!.punti > -15);
  if (buoni.length && prob(r, limita((s.reputazione - 45) * 1.2, 0, 50))) {
    const c = scegli(r, buoni);
    z.contatto(c.id);
    const e = z.speciale("invito", luogo, "amicizia", 6, { altro: c.nome }, [c.id]);
    z.relazione(c.id, 5, PERCHE.invito, e.testo);
    return senti(z, "amicizia");
  }
  z.scrivi(luogo, "sorpresa", 5);
  senti(z, "sorpresa");
}

function tappaLibera(z: Scena, dove?: LuogoId) {
  const { s, g, r, slot } = z;
  const luogo = dove ?? scegliLuogo(z);
  g.tappe.push(luogo);
  s.energia = limita(s.energia - 13, 0, 100);
  if (luogo === "casa") return casa(z);
  const a = ABILITA_DI[luogo];
  if (a) provaAbilita(z, a, luogo);
  else if (luogo === "supermercato") lavora(z);
  if (luogo === "ristorante" && ha(s.io, "goloso") && s.monete >= 5) {
    z.monete(-2, PERCHE.dolce);
    z.umore(5);
  }
  const qui = presenti(s, g, luogo, slot);
  const voglia = limita(76 + (s.io.carattere.socievole - 50) * 0.6 + (luogo === "piazza" ? 20 : 0), 25, 97);
  if (qui.length && prob(r, voglia))
    return incontra(z, luogo, scegliPesato(r, qui, (c) => 12 + Math.abs(s.relazioni[c.id]!.punti) * 0.35 + (s.relazioni[c.id]!.incontrato ? 0 : 5)));
  if (luogo === "piazza") {
    if (prob(r, 50 + (ha(s.io, "distratto") ? 15 : 0) + bonus(s.io.carattere.curioso, 0.3))) sorpresaOInvito(z, luogo);
    else {
      z.scrivi(luogo, "solitudine", 3);
      senti(z, "solitudine");
    }
  } else if (prob(r, ha(s.io, "distratto") ? 18 : 9)) sorpresaOInvito(z, luogo);
}

function tappaObiettivo(z: Scena) {
  const { s, g, r } = z;
  const o = g.obiettivo;
  const def = OBIETTIVI.find((d) => d.id === o.id) ?? GIORNI_SPECIALI.find((d) => d.obiettivo.id === o.id)!.obiettivo;
  const altro = o.altro ? compagno(s, o.altro) : undefined;
  const io = s.io;
  g.tappe.push(o.luogo);
  s.energia = limita(s.energia - 13, 0, 100);

  const sicuro = (asse: Asse) => limita(38 + (io.carattere[asse] - 30) * 0.7 + s.umore.valore / 20, 15, 92);
  const p = o.prova;
  let ok: boolean;
  let primaVolta = false;
  switch (p.tipo) {
    case "abilita": ok = provaAbilita(z, p.abilita, o.luogo, true); break;
    case "lavoro": ok = lavora(z, true); break;
    case "riposo":
      ok = prob(r, 85);
      s.energia = limita(s.energia + 45, 0, 100);
      z.umore(ok ? 12 : 2);
      break;
    case "asse":
      ok = prob(r, sicuro(p.asse));
      senti(z, ok ? "riuscita" : "disastro");
      if (ok) z.asse(p.asse, 1, PERCHE.obiettivoRiuscito);
      break;
    case "incontro":
      primaVolta = !s.relazioni[altro!.id]!.incontrato;
      ok = prob(r, limita(sicuro(p.asse) + affinita(io, altro!) * 0.3, 15, 92));
      break;
  }

  // Il testo dell'obiettivo si usa una volta ogni 5 giorni, poi si pesca dal repertorio.
  const chiave = `esito-${o.id}-${ok}`;
  const fresco = s.giorno - (s.usati[chiave] ?? -99) > 5;
  const tipo: TipoEvento = p.tipo === "riposo" ? (ok ? "sorpresa" : "solitudine")
    : p.tipo === "incontro" ? (ok ? (p.esito === "pace" ? "pace" : "amicizia") : "disastro") : ok ? "riuscita" : "disastro";
  const v = { nome: io.nome, altro: altro?.nome, abilita: p.tipo === "abilita" ? NOME_ABILITA[p.abilita] : p.tipo === "incontro" && ABILITA_DI[o.luogo] ? NOME_ABILITA[ABILITA_DI[o.luogo]!] : undefined };
  const abilita = p.tipo === "abilita" ? p.abilita : undefined;
  let e: Evento;
  const haTesti = p.tipo === "abilita" || p.tipo === "lavoro";
  if (fresco || !haTesti) {
    const [testo, dice] = ok ? def.riesce : def.fallisce;
    s.usati[chiave] = s.giorno;
    const azione = p.tipo === "asse" || p.tipo === "incontro" ? p.azione : p.tipo === "riposo" ? "dormire" : p.tipo === "lavoro" ? "lavorare" : AZIONE_DI[p.abilita];
    e = z.evento({
      luogo: o.luogo, tipo, testo: riempi(testo, v), dice: riempi(dice, v), azione, abilita, altri: altro ? [altro.id] : [], importanza: 7 + r(),
      espressione: ok ? (p.tipo === "riposo" ? "assonnato" : p.tipo === "incontro" ? "felice" : "orgoglioso") : "imbarazzato",
    });
  } else {
    e = z.scrivi(o.luogo, tipo, 6, { abilita });
  }
  e.obiettivo = true;
  // L'opera nasce dopo la riuscita: nel racconto deve venire dopo.
  const i = g.eventi.indexOf(e);
  if (i > 0) {
    g.eventi.splice(i, 1);
    g.eventi.unshift(e);
  }

  if (p.tipo === "incontro") {
    const c = altro!;
    if (ok && p.esito === "pace") faPace(z, o.luogo, c, e);
    else if (ok && p.esito === "lezione") {
      z.contatto(c.id);
      insegna(z, o.luogo, c, ABILITA_DI[o.luogo]!, e);
      senti(z, "amicizia");
    } else if (ok) amicizia(z, o.luogo, c, { scritto: e, premio: 3 });
    else {
      // Anche un tentativo goffo è un contatto, tranne se non si è fatto nemmeno conoscere.
      if (!primaVolta) {
        z.contatto(c.id);
        z.relazione(c.id, p.esito === "pace" ? 2 : intero(r, -3, 2) || 1, PERCHE.tentativoGoffo, e.testo);
      }
      senti(z, "disastro");
    }
  }
  if (o.id === "figura" && ok) z.fama(6, PERCHE.buonGesto);
  if (p.tipo === "asse" && !ok && prob(r, 40)) z.fama(-1, riempi(PERCHE.figuraccia, { luogo: A_LUOGO[o.luogo] }));
  z.monete(ok ? o.premio + 1 : 4, ok ? PERCHE.obiettivoRiuscito : PERCHE.obiettivoFallito);
  g.riuscito = ok;
}

const AZIONE_DI: Record<Abilita, Evento["azione"]> = {
  studio: "studiare", cucina: "cucinare", costruzione: "costruire", orto: "piantare", musica: "suonare", sport: "correre",
};

// ───────────────────────── Giorni speciali e storie

/** L'episodio che può capitare solo in un giorno come questo. */
function eventoSpeciale(z: Scena, luogo: LuogoId) {
  const sp = specialeOggi(z.s);
  if (!sp) return;
  const [testo, dice, azione, espressione, monete] = scegli(z.r, sp.eventi);
  if (monete) z.monete(monete, PERCHE.moneta);
  z.evento({ luogo, tipo: "sorpresa", testo, dice, azione, espressione, altri: [], importanza: 9 + z.r() });
  senti(z, "sorpresa");
}

/** L'ultima tappa del giorno: la scelta del mattino arriva al dunque. */
function tappaStoria(z: Scena) {
  const { s, g, r } = z;
  const { def, cap, altro } = capitoloOggi(s)!;
  const t = s.trama!;
  g.tappe.push(cap.luogo);
  s.energia = limita(s.energia - 10, 0, 100);
  // Se nessuno gli ha detto cosa fare, decide da solo.
  const scelta = t.scelta ?? intero(r, 0, 1);
  const c = cap.scelte[scelta]!;
  const ok = prob(r, limita(probabilitaTrama(s.io, c.conta) + s.umore.valore / 15, 20, 92));
  const v = { nome: s.io.nome, altro: altro.nome };
  const perche = riempi(PERCHE.storia, { storia: def.titolo });
  const altri = cap.con ? [altro.id] : [];
  const [testo, dice, azione, espressione] = ok ? c.si : c.no;
  const tipo: TipoEvento = !ok ? "disastro" : cap.con ? "amicizia" : "riuscita";
  const e = z.evento({ luogo: cap.luogo, tipo, testo: riempi(testo, v), dice: riempi(dice, v), azione, espressione, altri, importanza: 13, storia: true });
  if (cap.con) {
    z.contatto(altro.id);
    z.relazione(altro.id, ok ? 4 : 1, perche, e.testo);
  }
  if (ok) t.somma += scelta === 0 ? 1 : -1;
  z.monete(ok ? 8 : 5, perche);
  senti(z, ok ? "riuscita" : "disastro");
  g.storia = { id: def.id, altro: altro.id, parte: t.parte, scelta, riuscita: ok, testo: e.testo };
  t.parte++;
  if (t.parte <= 2) return;
  const n = qualeFinale(t.somma), f = def.finali[n];
  const fine = z.evento({ luogo: cap.luogo, tipo: "sorpresa", testo: riempi(f.testo, v), dice: riempi(f.dice, v), azione: f.azione, espressione: "orgoglioso", altri: f.relazione >= 10 ? [altro.id] : [], importanza: 16, storia: true });
  z.contatto(altro.id);
  z.relazione(altro.id, f.relazione, perche, fine.testo);
  z.monete(f.monete, perche);
  z.fama(f.fama, perche);
  z.umore(20);
  const chiave = `${def.id}-${n}`;
  g.storia.finale = n;
  g.storia.nuovo = !s.finali.includes(chiave);
  // L'ultimo dell'elenco è il soprannome attuale.
  s.finali = [...s.finali.filter((x) => x !== chiave), chiave];
  s.trameFatte.push({ id: def.id, giorno: s.giorno });
}

// ───────────────────────── Momento educativo

const combacia = (s: Stato, m: MomentoDef, e: Evento) =>
  m.tipi.includes(e.tipo) && (!m.luoghi || m.luoghi.includes(e.luogo)) && (!m.azioni || m.azioni.includes(e.azione)) &&
  (!m.tratto || ha(s.io, m.tratto)) && (!m.conAltro || e.altri.length > 0);

function creaMomento(s: Stato, g: Giornata, slot: number) {
  const r = rng(s.seme, s.giorno, "momento");
  const e = g.eventi.filter((x) => x.slot === slot).sort((a, b) => b.importanza - a.importanza)[0]!;
  const adatti = MOMENTI.filter((m) => combacia(s, m, e));
  const tutti = adatti.length ? adatti : MOMENTI.filter((m) => m.tipi.includes(e.tipo) && !m.conAltro && !m.tratto);
  const eta = (m: MomentoDef) => s.giorno - (s.usati[`mo-${m.id}`] ?? -99);
  const freschi = tutti.filter((m) => eta(m) > 5);
  const m = freschi.length
    ? scegliPesato(r, freschi, (x) => 1 + (x.tratto ? 2.5 : 0) + (x.luoghi ? 1.5 : 0) + (x.azioni ? 0.5 : 0))
    : [...tutti].sort((a, b) => eta(b) - eta(a))[0]!;
  s.usati[`mo-${m.id}`] = s.giorno;
  const v = { nome: s.io.nome, altro: e.altri[0] ? compagno(s, e.altri[0]).nome : undefined };
  g.tappaMomento = slot;
  g.momento = {
    id: m.id,
    eventoId: e.id,
    domanda: riempi(m.domanda, v),
    risposte: mescola(r, m.risposte).map((x) => ({ ...x, testo: riempi(x.testo, v), reazione: riempi(x.reazione, v) })),
  };
}

/** Lo stesso consiglio non fa lo stesso effetto a tutti. Restituisce spostamento e umore reali. */
export function effettoRisposta(p: Pelosetto, r: RispostaMomento): { delta: number; umore: number } {
  let d = Math.abs(r.delta);
  let u = r.umore;
  if (r.stile === "severo") {
    if (ha(p, "permaloso") || p.carattere.sereno < 35) u -= 6;
    if (ha(p, "testardo")) d -= 1;
    if (p.carattere.diligente > 60) d += 1;
  } else if (r.stile === "dolce") {
    if (p.carattere.gentile < 35 || ha(p, "brontolone")) d -= 1;
    if (ha(p, "romantico") || p.carattere.sereno < 40) d += 1;
  } else {
    if (ha(p, "testardo") || p.carattere.curioso > 60) d += 1;
    if (ha(p, "distratto")) d -= 1;
  }
  return { delta: Math.sign(r.delta) * limita(d, 2, 5), umore: u };
}

// ───────────────────────── Le due fasi del giorno

function apriGiornata(s: Stato, o: Obiettivo): Giornata {
  for (const c of s.compagni) s.relazioni[c.id]!.oggi = 0;
  const programma = programmaDelGiorno(s);
  if (o.altro) programma[o.altro]![0] = o.luogo;
  s.casa.ospiti = [];
  s.casa.suona = null;
  return (s.giornata = { giorno: s.giorno, obiettivo: o, riuscito: false, tappe: [], programma, eventi: [], momento: null, tappaMomento: 1, cambiamenti: [] });
}

// ───── Giornata libera: si va dove si vuole e si sceglie cosa fare

export const eLibera = (s: Stato) => !!s.giornata?.libera;
export function iniziaLibera(s: Stato, partenza: [number, number]): void {
  if (s.fase !== "mattina") throw new Error("La giornata è già cominciata");
  const g = apriGiornata(s, { id: "libera", testo: "Giornata libera", motivo: "", luogo: "piazza", prova: { tipo: "riposo" }, premio: 0 });
  g.riuscito = true;
  g.libera = { mosse: [{ da: partenza, a: partenza, t0: 0 }], inizi: [], fine: false, rientro: null };
  s.fase = "libera";
}
/** Quante cose può ancora fare oggi. L'ultima è della storia, se c'è una puntata. */
export function turniLiberi(s: Stato): number {
  const g = s.giornata!;
  return Math.max(0, TAPPE - g.tappe.length - (capitoloOggi(s) && !g.storia ? 1 : 0));
}
export const puntataQui = (s: Stato, l: LuogoId) => !s.giornata?.storia && capitoloOggi(s)?.cap.luogo === l;
export type Impedimento = "turni" | "stanco" | "chiuso" | null;
export function impedimento(s: Stato, luogo: LuogoId): Impedimento {
  if (chiuso(s, luogo)) return "chiuso";
  if (puntataQui(s, luogo)) return null;
  if (turniLiberi(s) <= 0) return "turni";
  return s.energia < 12 && luogo !== "casa" ? "stanco" : null;
}
/** Chi è in casa adesso, durante una giornata libera o la sera. */
export function presenzeInCasa(s: Stato): Record<string, string[]> {
  if (s.fase === "sera" || s.fase === "mattina") return inCasaLaSera(s);
  return inCasa(s, s.giornata!.programma, Math.min(TAPPE - 1, s.giornata!.tappe.length));
}

function turno(s: Stato, f: (z: Scena) => void) {
  const g = s.giornata;
  if (s.fase !== "libera" || !g) throw new Error("Non è una giornata libera");
  const slot = g.tappe.length;
  const z = new Scena(s, g, slot, rng(s.seme, s.giorno, "tappa", slot));
  f(z);
  if (g.momento && slot === g.tappaMomento + 1) eventoSpeciale(z, g.tappe[slot]!);
  if (!g.momento && slot >= 1) {
    creaMomento(s, g, slot);
    s.fase = "momento";
  }
}
export function faiQui(s: Stato, luogo: LuogoId): void {
  if (impedimento(s, luogo)) throw new Error("Qui adesso non si può");
  turno(s, (z) => (puntataQui(s, luogo) ? tappaStoria(z) : tappaLibera(z, luogo)));
}
/** Va incontro a qualcuno che è in giro. */
export function incontraQui(s: Stato, id: string): void {
  const luogo = s.giornata?.programma[id]?.[s.giornata.tappe.length];
  if (!luogo || luogo === "casa" || turniLiberi(s) <= 0) throw new Error("Non è qui");
  turno(s, (z) => {
    z.g.tappe.push(luogo);
    s.energia = limita(s.energia - 6, 0, 100);
    incontra(z, luogo, compagno(s, id));
  });
}

/** Cosa fanno insieme in casa di un compagno, dopo che ha aperto. */
export function faiVisita(s: Stato, id: string, quale: number, casetta: number): { ok: boolean; testo: string } {
  const v = s.visite[id], a = ATTIVITA[quale], c = compagno(s, id);
  if (!a || !c || v?.giorno !== s.giorno || v.risposta !== "entra" || v.fatta || s.monete < a.costo || !presenzeInCasa(s)[id]) throw new Error("Visita non disponibile");
  const sera = s.fase === "sera";
  if (sera ? visitaSerale(s) : s.fase !== "libera" || turniLiberi(s) <= 0) throw new Error("Per oggi basta così");
  const altri = (presenzeInCasa(s)[id] ?? []).filter((x) => x !== id);
  let esito = { ok: false, testo: "" };
  const fai = (z: Scena) => {
    const p = limita(48 + (s.io.carattere[a.asse] - 50) * 0.6 + affinita(s.io, c) * 0.25 + s.umore.valore / 20, 15, 92);
    const ok = prob(z.r, p);
    const [testo, dice, espressione] = scegli(z.r, ok ? a.si : a.no);
    const nomi = { nome: s.io.nome, altro: c.nome };
    esito = { ok, testo: riempi(testo, nomi) };
    const perche = riempi(PERCHE.visita, nomi);
    if (a.costo) z.monete(-a.costo, perche);
    z.contatto(id);
    if (!sera) {
      z.g.tappe.push("casa");
      s.energia = limita(s.energia - 6, 0, 100);
      z.evento({ luogo: "casa", tipo: ok ? "amicizia" : "disastro", testo: esito.testo, dice: riempi(dice, nomi), azione: a.azione, espressione, altri: [id], importanza: 8 + z.r(), visita: { id, casetta } });
    }
    // Chi era già in visita conosce anche lui il nuovo arrivato.
    for (const x of altri) {
      z.contatto(x);
      z.relazione(x, 3, perche, esito.testo);
    }
    z.relazione(id, ok ? 9 : 2, perche, esito.testo);
    senti(z, ok ? "amicizia" : "disastro");
  };
  if (sera) fai(new Scena(s, s.giornata!, SERA, rng(s.seme, s.giorno, "visita", id)));
  else turno(s, fai);
  v.fatta = true;
  return esito;
}
/** Di sera c'è tempo per una visita sola. */
export const visitaSerale = (s: Stato) => !!s.giornata?.cambiamenti.some((c) => c.slot === SERA && c.perche.startsWith(PERCHE.visita.split("{")[0]!));

/** Basta giri: chiude la giornata libera, con la puntata di oggi se manca ancora. */
export function finisciLibera(s: Stato): void {
  const g = s.giornata;
  if (s.fase !== "libera" || !g?.libera) throw new Error("Non è una giornata libera");
  const nuova = () => new Scena(s, g, g.tappe.length, rng(s.seme, s.giorno, "tappa", g.tappe.length));
  if (capitoloOggi(s) && !g.storia && g.tappe.length < TAPPE) tappaStoria(nuova());
  while (g.eventi.length < 2 && g.tappe.length < TAPPE) tappaLibera(nuova());
  g.libera.fine = true;
  if (g.momento) return chiudiGiornata(s, g);
  creaMomento(s, g, g.tappe.length - 1);
  s.fase = "momento";
}

// ───── Chi viene a trovarlo la sera

function visiteSerali(s: Stato, z: Scena) {
  s.casa.ospiti = [];
  s.casa.suona = null;
  if (s.casa.porta === "chiusa") {
    s.energia = limita(s.energia + 8, 0, 100);
    return;
  }
  const amiche = mescola(z.r, s.compagni.filter((c) => s.relazioni[c.id]!.incontrato && s.relazioni[c.id]!.punti >= 8));
  if (s.casa.porta === "campanello") {
    if (amiche[0] && prob(z.r, 50)) s.casa.suona = amiche[0].id;
    return;
  }
  for (const c of amiche) if (s.casa.ospiti.length < postiCasa(s.casa.livello) - 1 && prob(z.r, 30)) entraOspite(s, z, c.id);
}
function entraOspite(s: Stato, z: Scena, id: string) {
  s.casa.ospiti.push(id);
  z.contatto(id);
  z.relazione(id, 3, PERCHE.ospite, `${PERCHE.ospite}.`);
  s.energia = limita(s.energia - 4, 0, 100);
  z.umore(4);
}
export function rispondiPorta(s: Stato, si: boolean): void {
  const id = s.casa.suona;
  if (s.fase !== "sera" || !id) throw new Error("Non suona nessuno");
  const z = new Scena(s, s.giornata!, SERA, rng(s.seme, s.giorno, "porta"));
  s.casa.suona = null;
  if (si) entraOspite(s, z, id);
  else {
    const perche = riempi(PERCHE.portaChiusa, { altro: compagno(s, id).nome });
    z.relazione(id, -2, perche, `${perche}.`);
  }
}

export function scegliObiettivo(s: Stato, indice: number): void {
  const o = s.obiettivi[indice];
  if (s.fase !== "mattina" || !o) throw new Error("Obiettivo non disponibile");
  const g = apriGiornata(s, o);
  tappaObiettivo(new Scena(s, g, 0, rng(s.seme, s.giorno, "tappa", 0)));
  s.usati[`ob-${o.id}`] = s.giorno;
  tappaLibera(new Scena(s, g, 1, rng(s.seme, s.giorno, "tappa", 1)));
  const forte = Math.max(...g.eventi.filter((e) => e.slot === 1).map((e) => e.importanza));
  if (forte < 6) tappaLibera(new Scena(s, g, 2, rng(s.seme, s.giorno, "tappa", 2)));
  creaMomento(s, g, forte < 6 ? 2 : 1);
  s.fase = "momento";
}

export function rispondi(s: Stato, indice: number): void {
  const g = s.giornata;
  const m = g?.momento;
  const x = m?.risposte[indice];
  if (s.fase !== "momento" || !g || !m || !x) throw new Error("Risposta non disponibile");
  const z = new Scena(s, g, g.tappaMomento, rng(s.seme, s.giorno, "risposta"));
  const perche = riempi(PERCHE.educazione, { risposta: x.testo });
  const eff = effettoRisposta(s.io, x);
  z.asse(x.asse, eff.delta, perche);
  z.umore(eff.umore);
  const e = g.eventi.find((k) => k.id === m.eventoId)!;
  if (x.relazione && e.altri[0]) z.relazione(e.altri[0], x.relazione, perche, x.reazione);
  if (x.reputazione) z.fama(x.reputazione, perche);
  if (x.monete) z.monete(x.monete, perche);
  if (x.energia) s.energia = limita(s.energia + x.energia, 0, 100);
  m.scelta = indice;
  m.esito = x.reazione;
  if (g.libera) {
    if (g.libera.fine) chiudiGiornata(s, g);
    else s.fase = "libera";
    return;
  }
  const storia = capitoloOggi(s);
  const dopo = g.tappe.length;
  for (let i = dopo; i < TAPPE; i++) {
    const z2 = new Scena(s, g, i, rng(s.seme, s.giorno, "tappa", i));
    if (storia && i === TAPPE - 1) tappaStoria(z2);
    else tappaLibera(z2);
    if (i === dopo) eventoSpeciale(z2, g.tappe[i]!);
  }
  chiudiGiornata(s, g);
}

function chiudiGiornata(s: Stato, g: Giornata) {
  const z = new Scena(s, g, SERA, rng(s.seme, s.giorno, "sera"));
  for (const c of s.compagni) {
    const f = raffredda(s, c.id);
    if (f) {
      const perche = riempi(PERCHE.trascurato, { giorni: f.giorni });
      z.relazione(c.id, f.delta, perche, perche + ".");
    }
  }
  // Anche i compagni imparano, a modo loro.
  for (const c of s.compagni) {
    if (c.visitatore) continue;
    const r = rng(s.seme, s.giorno, "impara", c.id);
    for (const l of g.programma[c.id]!) {
      const a = ABILITA_DI[l];
      if (a && c.abilita[a].livello < 9) impara(c, a, prob(r, probabilitaRiuscita(c, a, 0)));
    }
  }
  // L'umore di domani nasce dall'episodio più forte di oggi.
  const forte = [...g.eventi].sort((a, b) => b.importanza - a.importanza)[0]!;
  const v = s.umore.valore;
  const coerente = v >= 15 ? ["felice", "orgoglioso"] : v <= -15 ? ["triste", "arrabbiato", "spaventato", "imbarazzato"] : null;
  const e = coerente ? (g.eventi.filter((x) => coerente.includes(x.espressione)).sort((a, b) => b.importanza - a.importanza)[0] ?? forte) : forte;
  const tipo = s.energia < 14 ? "assonnato" : coerente ? (coerente.includes(e.espressione) ? e.espressione : v > 0 ? "felice" : "triste") : "neutro";
  s.umore = { tipo, valore: v, giorni: Math.abs(v) > 40 ? 2 : 1, perche: coerente ? e.testo : UMORE_MISTO };

  const attori = [...new Set(g.eventi.flatMap((x) => x.altri))].map((id) => {
    const c = compagno(s, id);
    return { id: c.id, nome: c.nome, dna: c.dna };
  });
  s.ricordi.unshift({
    giorno: s.giorno, seme: hash(s.seme, s.giorno, "video"), eventi: structuredClone(g.eventi),
    attori: [{ id: s.io.id, nome: s.io.nome, dna: s.io.dna }, ...attori],
    indossa: [...s.indossa], casa: s.casa.livello, fase: faseCrescita(s.giorno), tema: g.obiettivo.testo, speciale: specialeOggi(s)?.id,
    puntata: g.storia && (g.storia.finale !== undefined ? defTrama(g.storia.id).finali[g.storia.finale]!.titolo : defTrama(g.storia.id).titolo),
  });
  visiteSerali(s, z);
  s.fase = "sera";
}

export function giornoDopo(s: Stato): void {
  if (s.fase !== "sera") throw new Error("La giornata non è finita");
  s.giorno++;
  const letto = s.casa.arredi.some((a) => a.tipo === "letto") ? 6 : 0;
  s.energia = limita(s.energia + 46 + s.casa.livello * 4 + letto, 0, 100);
  s.casa.ospiti = [];
  s.casa.suona = null;
  s.umore.giorni--;
  s.umore.valore = Math.round(s.umore.valore * (s.umore.giorni > 0 ? 0.7 : 0.25));
  if (s.umore.giorni < 0) s.umore = { tipo: "neutro", valore: Math.round(s.umore.valore), giorni: 0, perche: UMORE_CALMO };
  for (const [k, g] of Object.entries(s.usati)) if (s.giorno - g > 12) delete s.usati[k];
  preparaMattina(s);
}
