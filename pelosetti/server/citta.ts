/** La città dal vivo: chi c'è, dove cammina, chi suona a quale porta e chi è in casa di chi. */
import { leggiCodice } from "../src/save/codice";
import { cellaLibera, postiCasa, type Cella } from "../src/sim/case";
import { CASE } from "../src/data/negozio";
import { ATTESA_PORTA, CHIUSO, type DaClient, type DaServer, type EsitoPorta, type Giocatore, type Posizione, type Profilo } from "../src/rete/protocollo";
import type { Db } from "./db";

export interface Filo {
  invia(m: DaServer): void;
  chiudi(codice: number): void;
}
interface Presente {
  id: string;
  filo: Filo | null;
  profilo: Profilo;
  pos: Posizione;
  bloccati: Set<string>;
  /** Casa in cui si trova, se è entrato da qualcuno (o dai suoi ospiti). */
  stanza: string | null;
  /** Porta a cui sta suonando. */
  suona: { a: string; scade: NodeJS.Timeout } | null;
  /** Chi gli ha detto di no, e fino a quando non può riprovare. */
  attesa: Map<string, number>;
  mosso: boolean;
  via: NodeJS.Timeout | null;
}
export const nomeDi = (p: Profilo) => {
  const r = leggiCodice(p.codice);
  return r.ok ? r.pelosetto.nome : "?";
};

export class Citta {
  private presenti = new Map<string, Presente>();
  /** Per ogni padrone, chi è dentro e in quale casella. */
  private stanze = new Map<string, Map<string, Cella>>();

  constructor(private readonly db: Db, private readonly o = { attesa: ATTESA_PORTA, grazia: 12, massimo: 100, riprova: 120 }) {}

  get online() {
    return [...this.presenti.values()].filter((p) => p.filo).length;
  }

  collegati() {
    return [...this.presenti.keys()];
  }
  private scheda(p: Presente): Giocatore {
    return { id: p.id, online: true, ...p.profilo, ...p.pos };
  }
  private vede = (a: Presente, b: string) => a.id !== b && !a.bloccati.has(b);
  private aTutti(da: string, m: DaServer) {
    for (const p of this.presenti.values()) if (this.vede(p, da)) p.filo?.invia(m);
  }

  async entra(id: string, filo: Filo, profilo: Profilo, pos: Posizione): Promise<boolean> {
    if (!this.presenti.has(id) && this.presenti.size >= this.o.massimo) {
      filo.chiudi(CHIUSO.troppi);
      return false;
    }
    const [vicini, bloccati, visite] = await Promise.all([this.db.vicini(id), this.db.bloccati(id), this.db.visiteNuove(id), this.db.aggiorna(id, nomeDi(profilo), profilo)]);
    let p = this.presenti.get(id);
    if (p) {
      // La stessa partita aperta altrove: vale l'ultima.
      if (p.filo && p.filo !== filo) p.filo.chiudi(CHIUSO.altrove);
      if (p.via) clearTimeout(p.via);
      Object.assign(p, { filo, profilo, pos, bloccati: new Set(bloccati), via: null });
    } else {
      p = { id, filo, profilo, pos, bloccati: new Set(bloccati), stanza: null, suona: null, attesa: new Map(), mosso: false, via: null };
      this.presenti.set(id, p);
    }
    const mio = p;
    const lista = new Map<string, Giocatore>(vicini.map((r) => [r.id, { id: r.id, online: false, ...r.profilo, x: 0, y: 0, dentro: true }]));
    for (const x of this.presenti.values()) if (this.vede(mio, x.id)) lista.set(x.id, this.scheda(x));
    filo.invia({ t: "benvenuto", id, giocatori: [...lista.values()], visite });
    this.aTutti(id, { t: "giocatore", g: this.scheda(mio) });
    this.sistema(id);
    // Se era in una stanza prima che cadesse la linea, è ancora lì. Lo stesso per chi sta suonando.
    if (mio.stanza) this.mostraStanza(mio.stanza, mio);
    for (const x of this.presenti.values()) if (x.suona?.a === id) filo.invia({ t: "suonano", da: x.id, secondi: this.o.attesa });
    return true;
  }

  /** La linea è caduta: per qualche secondo lo si aspetta, senza farlo sparire. */
  cade(id: string, filo: Filo) {
    const p = this.presenti.get(id);
    if (!p || p.filo !== filo) return;
    p.filo = null;
    p.via = setTimeout(() => this.parte(id), this.o.grazia * 1000);
  }
  /** Esce davvero: dopo l'attesa, oppure subito se è stato cancellato o sospeso. */
  parte(id: string, codice?: number) {
    const p = this.presenti.get(id);
    if (!p) return;
    if (p.via) clearTimeout(p.via);
    this.smetti(p);
    for (const x of this.presenti.values()) if (x.suona?.a === id) this.esito(x, "assente");
    this.esci(p);
    this.svuota(id);
    this.presenti.delete(id);
    this.aTutti(id, { t: codice === undefined ? "parte" : "via", id });
    if (codice !== undefined) p.filo?.chiudi(codice);
  }

  /** Ogni pochi decimi di secondo: solo chi si è mosso, tutti insieme. */
  battito() {
    const mossi = [...this.presenti.values()].filter((p) => p.mosso);
    if (!mossi.length) return;
    for (const p of this.presenti.values()) {
      const v = mossi.filter((m) => this.vede(p, m.id));
      if (v.length) p.filo?.invia({ t: "pos", p: v.map((m) => [m.id, m.pos.x, m.pos.y, m.pos.dentro ? 1 : 0]) });
    }
    for (const m of mossi) m.mosso = false;
  }

  async riceve(id: string, m: DaClient): Promise<void> {
    const p = this.presenti.get(id);
    if (!p) return;
    switch (m.t) {
      case "pos":
        p.pos = { x: m.x, y: m.y, dentro: m.dentro };
        p.mosso = true;
        return;
      case "profilo": {
        const { t: _, ...profilo } = m;
        p.profilo = profilo;
        this.aTutti(id, { t: "giocatore", g: this.scheda(p) });
        this.sistema(id);
        return this.db.aggiorna(id, nomeDi(profilo), profilo);
      }
      case "gesto": {
        const s = p.stanza && this.stanze.get(p.stanza);
        if (s) for (const x of s.keys()) this.presenti.get(x)?.filo?.invia({ t: "gesto", da: id, g: m.g, stanza: true });
        else this.aTutti(id, { t: "gesto", da: id, g: m.g, stanza: false });
        return;
      }
      case "suona": return this.suona(p, m.a);
      case "smetti": return this.smetti(p);
      case "rispondi": {
        const x = this.presenti.get(m.a);
        if (x?.suona?.a !== id) return;
        if (m.si) return this.accogli(x, p);
        x.attesa.set(id, Date.now() + this.o.riprova * 1000);
        return this.esito(x, "no");
      }
      case "cella": {
        const s = p.stanza && this.stanze.get(p.stanza), padrone = p.stanza && this.presenti.get(p.stanza);
        if (!s || !padrone || !this.libera(padrone, s, [m.x, m.y], id)) return;
        s.set(id, [m.x, m.y]);
        return this.mostraStanza(padrone.id);
      }
      case "esci": return this.esci(p);
      case "raggiungi": {
        if (!this.stanze.has(id) || p.stanza === id) return;
        this.esci(p);
        this.metti(p, p);
        return;
      }
      case "letto": return this.db.visiteLette(id);
      case "blocca": {
        if (m.a === id || !(await this.db.blocca(id, m.a))) return;
        const x = this.presenti.get(m.a);
        p.bloccati.add(m.a);
        x?.bloccati.add(id);
        if (p.suona?.a === m.a) this.smetti(p);
        if (x?.suona?.a === id) this.esito(x, "no");
        // Non restano insieme nemmeno in casa: esce l'ospite, o chi ha bloccato se è un terzo a ospitarli.
        if (x && p.stanza && p.stanza === x.stanza) this.esci(p.stanza === id ? x : p);
        else if (x?.stanza === id) this.esci(x);
        p.filo?.invia({ t: "via", id: m.a });
        x?.filo?.invia({ t: "via", id });
        return;
      }
    }
  }

  // ───── Porta

  private async suona(p: Presente, a: string) {
    this.smetti(p);
    const no = (esito: EsitoPorta) => p.filo?.invia({ t: "porta", a, esito });
    if (a === p.id || p.bloccati.has(a)) return no("impossibile");
    const x = this.presenti.get(a);
    if (!x?.filo) {
      await this.db.segnaVisita(p.id, a, "assente");
      return no("assente");
    }
    if (x.profilo.casa.porta === "chiusa") return no("chiusa");
    if (this.piena(x)) return no("piena");
    if (x.profilo.casa.porta === "aperta") return this.accogli(p, x);
    if ((p.attesa.get(a) ?? 0) > Date.now()) return no("aspetta");
    p.suona = { a, scade: setTimeout(() => {
      p.attesa.set(a, Date.now() + this.o.riprova * 1000);
      this.esito(p, "scaduto");
    }, this.o.attesa * 1000) };
    x.filo.invia({ t: "suonano", da: p.id, secondi: this.o.attesa });
  }
  private smetti(p: Presente) {
    if (!p.suona) return;
    clearTimeout(p.suona.scade);
    this.presenti.get(p.suona.a)?.filo?.invia({ t: "smette", id: p.id });
    p.suona = null;
  }
  private esito(p: Presente, esito: EsitoPorta) {
    const a = p.suona?.a;
    if (!a) return;
    this.smetti(p);
    p.filo?.invia({ t: "porta", a, esito });
  }
  private async accogli(ospite: Presente, padrone: Presente) {
    const a = padrone.id;
    if (this.piena(padrone)) {
      if (ospite.suona) return this.esito(ospite, "piena");
      return void ospite.filo?.invia({ t: "porta", a, esito: "piena" });
    }
    this.smetti(ospite);
    this.esci(ospite);
    // Chi stava ricevendo ospiti in casa propria non può essere in due posti.
    this.svuota(ospite.id);
    ospite.filo?.invia({ t: "porta", a, esito: "entra" });
    this.metti(ospite, padrone);
    if (await this.db.segnaVisita(ospite.id, a, "entrato")) padrone.filo?.invia({ t: "visita", v: { da: ospite.id, nome: nomeDi(ospite.profilo), esito: "entrato", quando: new Date().toISOString() } });
  }

  // ───── Stanze

  /** Il padrone occupa sempre un posto, anche quando è in giro. */
  private piena(padrone: Presente) {
    const ospiti = [...(this.stanze.get(padrone.id)?.keys() ?? [])].filter((x) => x !== padrone.id).length;
    return ospiti + 1 >= postiCasa(padrone.profilo.casa.livello) || !this.trova(padrone, this.stanze.get(padrone.id) ?? new Map());
  }
  private libera(padrone: Presente, s: Map<string, Cella>, c: Cella, tranne?: string) {
    return cellaLibera(padrone.profilo.casa.livello, padrone.profilo.casa.arredi, ...c) && ![...s].some(([id, k]) => id !== tranne && k[0] === c[0] && k[1] === c[1]);
  }
  private trova(padrone: Presente, s: Map<string, Cella>, tranne?: string): Cella | null {
    const L = CASE[padrone.profilo.casa.livello]!.lato;
    // Si entra dal davanti.
    for (let k = 2 * L - 2; k >= 0; k--) for (let x = L - 1; x >= 0; x--) {
      const c: Cella = [x, k - x];
      if (c[1] >= 0 && c[1] < L && this.libera(padrone, s, c, tranne)) return c;
    }
    return null;
  }
  private metti(p: Presente, padrone: Presente) {
    const s = this.stanze.get(padrone.id) ?? new Map<string, Cella>(), c = this.trova(padrone, s);
    if (!c) return;
    s.set(p.id, c);
    this.stanze.set(padrone.id, s);
    p.stanza = padrone.id;
    this.mostraStanza(padrone.id);
  }
  private mostraStanza(padrone: string, solo?: Presente) {
    const s = this.stanze.get(padrone);
    if (!s) return;
    const m: DaServer = { t: "stanza", s: { padrone, dentro: [...s].map(([id, [x, y]]) => ({ id, x, y })) } };
    if (solo) return solo.filo?.invia(m);
    // Anche il padrone in giro sa chi ha in casa.
    for (const x of new Set([...s.keys(), padrone])) this.presenti.get(x)?.filo?.invia(m);
  }
  private esci(p: Presente) {
    const dove = p.stanza, s = dove && this.stanze.get(dove);
    p.stanza = null;
    if (!dove || !s) return;
    s.delete(p.id);
    if (dove !== p.id) p.filo?.invia({ t: "stanza", s: null });
    // Senza ospiti la stanza si chiude da sola.
    if (![...s.keys()].some((x) => x !== dove)) this.svuota(dove);
    else this.mostraStanza(dove);
  }
  private svuota(padrone: string) {
    const s = this.stanze.get(padrone);
    if (!s) return;
    this.stanze.delete(padrone);
    for (const id of new Set([...s.keys(), padrone])) {
      const p = this.presenti.get(id);
      if (!p) continue;
      if (p.stanza === padrone) p.stanza = null;
      p.filo?.invia({ t: "stanza", s: null, ...(id !== padrone && { perche: "padrone" as const }) });
    }
  }
  /** Il padrone ha spostato i mobili: chi ci è finito sotto si sposta. */
  private sistema(padrone: string) {
    const s = this.stanze.get(padrone), p = this.presenti.get(padrone);
    if (!s || !p) return;
    if (p.profilo.casa.porta === "chiusa") return this.svuota(padrone);
    for (const [id, c] of s) if (!this.libera(p, s, c, id)) {
      const n = this.trova(p, s, id);
      if (n) s.set(id, n);
    }
    this.mostraStanza(padrone);
  }
}
