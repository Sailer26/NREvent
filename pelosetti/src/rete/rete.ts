/** Il collegamento con la città online. Senza server questa classe non si crea nemmeno. */
import type { DNA } from "../pet/dna";
import { creaCodice, leggiCodice } from "../save/codice";
import type { Stato } from "../sim/tipi";
import { CHIUSO, type DaClient, type DaServer, type EsitoPorta, type Gesto, type Giocatore, type Profilo, type Stanza, type Visita } from "./protocollo";

export interface Altro extends Giocatore {
  nome: string;
  dna: DNA;
  /** Dove lo si disegna: insegue la posizione vera senza saltare. */
  vx: number;
  vy: number;
  dx: number;
  dy: number;
  passo: number | null;
  strada: number;
  gesto: { g: Gesto; fino: number } | null;
}
export type StatoRete = "spento" | "collego" | "dentro" | "perso" | "altrove" | "fuori" | "pieno";
const MEMORIA = "pelosetti-online";
const DURATA_GESTO = 3500;

export const cServer = () => !!document.querySelector('meta[name="pelosetti-server"]');

export class Rete {
  stato: StatoRete = "spento";
  io = "";
  altri = new Map<string, Altro>();
  visite: Visita[] = [];
  stanza: Stanza | null = null;
  /** Porta a cui sto suonando. */
  suono: string | null = null;
  /** Chi suona da me. */
  suonano: string[] = [];
  mioGesto: { g: Gesto; fino: number } | null = null;
  /** Qualcosa è cambiato: l'interfaccia si ridisegna. */
  cambia: () => void = () => {};
  esito: (a: string, e: EsitoPorta) => void = () => {};
  stanzaCambia: (prima: Stanza | null, perche?: "padrone") => void = () => {};

  private chiave: string | null = null;
  private ws: WebSocket | null = null;
  private prove = 0;
  private timer = 0;
  private profilo: Profilo | null = null;
  private firma = "";
  private pos = { x: 15, y: 17, dentro: true };
  private mandata = "";
  private mandataA = 0;
  private profiloA = 0;

  constructor() {
    try {
      this.chiave = localStorage.getItem(MEMORIA);
    } catch {
      // Senza memoria si entra lo stesso, ma solo per questa volta.
    }
    addEventListener("online", () => this.stato === "perso" && this.collega());
  }
  get iscritto() {
    return !!this.chiave;
  }
  get online() {
    return [...this.altri.values()].filter((a) => a.online);
  }

  static profiloDi(s: Stato): Profilo {
    return { codice: creaCodice(s.io), giorno: s.giorno, indossa: [...s.indossa], casa: { livello: s.casa.livello, porta: s.casa.porta, arredi: s.casa.arredi.map((a) => ({ ...a })) } };
  }

  async iscrivi(s: Stato, invito: string): Promise<"ok" | "invito" | "troppi" | "rete" | "altro"> {
    let r: Response;
    try {
      r = await fetch("/api/entra", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ invito, profilo: Rete.profiloDi(s) }) });
    } catch {
      return "rete";
    }
    if (r.status !== 201) return r.status === 429 ? "troppi" : r.status === 403 ? "invito" : r.status >= 500 ? "rete" : "altro";
    this.chiave = ((await r.json()) as { chiave: string }).chiave;
    try {
      localStorage.setItem(MEMORIA, this.chiave);
    } catch {
      // Vedi sopra.
    }
    this.avvia(s);
    return "ok";
  }
  async lascia(): Promise<"ok" | "sospeso" | "rete"> {
    try {
      const r = await fetch("/api/io", { method: "DELETE", headers: { authorization: `Bearer ${this.chiave}` } });
      // 404: sul server non c'è già più niente.
      if (r.status === 403) return "sospeso";
      if (!r.ok && r.status !== 404) return "rete";
    } catch {
      return "rete";
    }
    this.chiave = null;
    try {
      localStorage.removeItem(MEMORIA);
    } catch {
      // Vedi sopra.
    }
    this.spegni("spento");
    return "ok";
  }

  avvia(s: Stato) {
    this.profilo = Rete.profiloDi(s);
    this.firma = JSON.stringify(this.profilo);
    if (this.chiave) this.collega();
  }
  private spegni(stato: StatoRete) {
    clearTimeout(this.timer);
    const ws = this.ws, prima = this.stanza;
    this.ws = null;
    ws?.close();
    this.stato = stato;
    this.altri.clear();
    this.suonano = [];
    this.suono = null;
    this.stanza = null;
    if (prima) this.stanzaCambia(prima);
    this.cambia();
  }

  collega() {
    if (!this.chiave || !this.profilo) return;
    clearTimeout(this.timer);
    const vecchio = this.ws;
    this.ws = null;
    vecchio?.close();
    if (this.stato !== "perso") this.stato = "collego";
    this.cambia();
    const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/vivo`);
    this.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify({ t: "ciao", chiave: this.chiave, ...this.profilo, ...this.pos }));
    ws.onmessage = (e) => ws === this.ws && this.riceve(JSON.parse(String(e.data)) as DaServer);
    ws.onclose = (e) => {
      if (ws !== this.ws) return;
      this.ws = null;
      if (e.code === CHIUSO.altrove) return this.spegni("altrove");
      if (e.code === CHIUSO.chiave) return this.spegni("fuori");
      if (e.code === CHIUSO.troppi) return this.spegni("pieno");
      this.stato = "perso";
      this.suono = null;
      this.suonano = [];
      // Sempre più di rado, e non tutti insieme quando il server riparte.
      this.timer = window.setTimeout(() => this.collega(), Math.min(30_000, 1000 * 2 ** this.prove++) * (0.7 + Math.random() * 0.6));
      this.cambia();
    };
  }
  private manda(m: DaClient) {
    if (this.ws?.readyState === WebSocket.OPEN && this.stato === "dentro") this.ws.send(JSON.stringify(m));
  }

  private metti(g: Giocatore) {
    const r = leggiCodice(g.codice), v = this.altri.get(g.id);
    if (!r.ok) return;
    const { nome, dna } = r.pelosetto;
    this.altri.set(g.id, { vx: g.x, vy: g.y, dx: 0, dy: 1, passo: null, strada: 0, gesto: null, ...v, ...g, nome, dna });
  }
  private riceve(m: DaServer) {
    switch (m.t) {
      case "benvenuto": {
        this.stato = "dentro";
        this.prove = 0;
        this.io = m.id;
        const ids = new Set(m.giocatori.map((g) => g.id));
        for (const id of this.altri.keys()) if (!ids.has(id)) this.altri.delete(id);
        m.giocatori.forEach((g) => this.metti(g));
        this.visite = m.visite;
        this.suonano = [];
        // Se la stanza c'è ancora, il server la rimanda subito dopo.
        const prima = this.stanza;
        this.stanza = null;
        if (prima) this.stanzaCambia(prima);
        this.mandata = "";
        break;
      }
      case "giocatore": this.metti(m.g); break;
      case "parte": {
        const a = this.altri.get(m.id);
        if (a) a.online = false;
        this.suonano = this.suonano.filter((x) => x !== m.id);
        break;
      }
      case "via":
        this.altri.delete(m.id);
        this.suonano = this.suonano.filter((x) => x !== m.id);
        this.visite = this.visite.filter((v) => v.da !== m.id);
        break;
      case "pos": {
        let casa = false;
        for (const [id, x, y, dentro] of m.p) {
          const a = this.altri.get(id);
          if (!a) continue;
          casa ||= a.dentro !== !!dentro;
          Object.assign(a, { x, y, dentro: !!dentro });
        }
        // Chi cammina si vede in città: i pannelli cambiano solo se entra o esce di casa.
        if (!casa) return;
        break;
      }
      case "gesto": {
        const q = { g: m.g, fino: performance.now() + DURATA_GESTO };
        if (m.da === this.io) this.mioGesto = q;
        else {
          const a = this.altri.get(m.da);
          if (a) a.gesto = q;
        }
        return;
      }
      case "suonano": if (!this.suonano.includes(m.da)) this.suonano.push(m.da); break;
      case "smette": this.suonano = this.suonano.filter((x) => x !== m.id); break;
      case "porta":
        this.suono = null;
        this.esito(m.a, m.esito);
        break;
      case "stanza": {
        const prima = this.stanza;
        this.stanza = m.s;
        this.stanzaCambia(prima, m.perche);
        break;
      }
      case "visita": this.visite.unshift(m.v); break;
    }
    this.cambia();
  }

  // ───── Azioni
  suona(a: string) {
    if (this.stato !== "dentro") return;
    this.suono = a;
    this.manda({ t: "suona", a });
    this.cambia();
  }
  smetti() {
    this.suono = null;
    this.manda({ t: "smetti" });
    this.cambia();
  }
  rispondi(a: string, si: boolean) {
    this.suonano = this.suonano.filter((x) => x !== a);
    this.manda({ t: "rispondi", a, si });
    this.cambia();
  }
  gesto(g: Gesto) {
    if (this.mioGesto && this.mioGesto.fino - performance.now() > DURATA_GESTO - 800) return;
    this.mioGesto = { g, fino: performance.now() + DURATA_GESTO };
    this.manda({ t: "gesto", g });
  }
  cella(x: number, y: number) {
    this.manda({ t: "cella", x, y });
  }
  esci() {
    this.manda({ t: "esci" });
  }
  raggiungi() {
    this.manda({ t: "raggiungi" });
  }
  blocca(a: string) {
    this.manda({ t: "blocca", a });
  }
  letto() {
    this.visite = [];
    this.manda({ t: "letto" });
    this.cambia();
  }

  /** A ogni fotogramma: manda ciò che è cambiato di me e fa camminare gli altri. */
  passo(s: Stato, io: { x: number; y: number; dentro: boolean }, dt: number) {
    const ora = performance.now();
    this.pos = { x: Math.round(io.x * 100) / 100, y: Math.round(io.y * 100) / 100, dentro: io.dentro };
    if (this.stato === "dentro") {
      const k = JSON.stringify(this.pos);
      if (k !== this.mandata && ora - this.mandataA > 300) {
        this.mandata = k;
        this.mandataA = ora;
        this.manda({ t: "pos", ...this.pos });
      }
    }
    if (ora - this.profiloA > 1000) {
      this.profiloA = ora;
      const p = Rete.profiloDi(s), f = JSON.stringify(p);
      if (f !== this.firma) {
        this.firma = f;
        this.profilo = p;
        this.manda({ t: "profilo", ...p });
      }
    }
    if (this.mioGesto && this.mioGesto.fino < ora) this.mioGesto = null;
    for (const a of this.altri.values()) {
      if (a.gesto && a.gesto.fino < ora) a.gesto = null;
      const dx = a.x - a.vx, dy = a.y - a.vy, d = Math.hypot(dx, dy);
      if (d > 3) Object.assign(a, { vx: a.x, vy: a.y, passo: null });
      else if (d > 0.02) {
        // In mezzo secondo raggiunge l'ultima posizione nota: il passo resta continuo tra un invio e l'altro.
        const q = Math.min(1, dt / 0.35);
        a.vx += dx * q;
        a.vy += dy * q;
        a.strada += d * q;
        a.passo = a.strada;
        if (d > 0.06) Object.assign(a, { dx, dy });
      } else a.passo = null;
    }
  }
}
