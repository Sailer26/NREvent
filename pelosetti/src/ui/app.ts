import { CASA_MIA, creaOrario, type Orario } from "../city/orario";
import { inquilini, sistemaTappe, vaiVerso } from "../city/libero";
import { PORTE, posti, type Punto } from "../city/mappa";
import type { Tocco, Vista } from "../city/vista";
import { T } from "../data/interfaccia";
import { A_LUOGO, NOME_UMORE } from "../data/testi";
import { apri, Archivio, SalvataggioNonValido, type Salvataggio } from "../save/salvataggio";
import { eLibera, faiQui, faseCrescita, finisciLibera, giornoDopo, incontraQui, iniziaLibera, rispondiPorta, rispondi, scegliObiettivo } from "../sim/giornata";
import { VERSIONE } from "../sim/partita";
import { capitoloOggi, scegliTrama } from "../sim/trame";
import { riempi } from "../sim/testo";
import { DICE_GESTO, O } from "../data/online";
import { cServer, Rete } from "../rete/rete";
import type { Stanza } from "../rete/protocollo";
import { aggiornaStanza, chiaveOnline, dentroStanza, disegnaCampanello, faseDi, pannelloGiocatore, pannelloOnline, pannelloStanza } from "./online";
import type { LuogoId, Stato } from "../sim/tipi";
import { chiaveLibera, comandiLibera, pannelloMete, pannelloVisita } from "./libera";
import { bottone, bottoneIcona, h, icona, svuota, type Icona } from "./dom";
import { pannelloMattina, pannelloMomento, pannelloEsito, pannelloSera } from "./giorno";
import { mostraNascita } from "./nascita";
import { pannelloAmici, pannelloCompagno } from "./amici";
import { pannelloCasa } from "./casa";
import "./codice";
import "./opere";
import { guardaGiorno, pannelloVideo } from "./video";
import { ascoltaPrimoTocco, impostaAudio, silenzia, suona } from "./suoni";
import { pannelloLuogo, pannelloPelosetto } from "./scheda";
import { pannelloImpostazioni } from "./impostazioni";
import { ritratto } from "./tele";

export type Scheda = "citta" | "pelosetto" | "amici" | "casa" | "video";
type Extra = { tipo: "luogo"; id: string } | { tipo: "compagno"; id: string } | { tipo: "impostazioni" } | { tipo: "mete" } | { tipo: "visita" | "giocatore"; id: string } | { tipo: "online" } | { tipo: "stanza" } | null;

const SCHEDE: { id: Scheda; icona: Icona; vista?: (a: App) => HTMLElement }[] = [
  { id: "citta", icona: "citta" },
  { id: "pelosetto", icona: "pelosetto", vista: pannelloPelosetto },
  { id: "amici", icona: "amici", vista: pannelloAmici },
  { id: "casa", icona: "casa", vista: pannelloCasa },
  { id: "video", icona: "video", vista: pannelloVideo },
];

export class App {
  archivio = new Archivio();
  salva: Salvataggio | null = null;
  /** Solo se il gioco arriva dal suo server: aperto da file resta tutto locale. */
  rete: Rete | null = cServer() ? new Rete() : null;
  vista: Vista | null = null;
  orario!: Orario;
  scheda: Scheda = "citta";
  extra: Extra = null;
  pausa = false;
  velocita = 1;
  /** Il risultato della risposta, mostrato prima di riprendere. */
  esito = false;
  /** L'ultima visita, finché non esce: chi c'era e com'è andata. */
  visitaFatta: { id: string; testo: string; dentro: string[] } | null = null;
  /** Casetta a cui sta andando: all'arrivo si apre la porta. */
  private versoPorta: number | null = null;
  private ultimo = 0;
  private salvato = 0;
  private el!: Record<"citta" | "barra" | "nav" | "pannello" | "contenuto" | "comandi" | "lato" | "cronaca" | "porta", HTMLElement>;
  private chiave = "";
  private suonato = "";
  private scrollDi = "";
  private avvisoTimer = 0;

  constructor(readonly radice: HTMLElement, private readonly creaVista: (el: HTMLElement) => Promise<Vista>) {}

  get stato(): Stato {
    return this.salva!.stato;
  }
  /** Quello che il giocatore può sapere adesso: durante il giorno, com'era al mattino. */
  get noto(): Stato {
    return this.inGiro && this.salva!.prima ? this.salva!.prima : this.stato;
  }
  get tempo() {
    return this.salva!.tempo;
  }
  /** La giornata sta scorrendo e la sera non è ancora arrivata. */
  get inGiro(): boolean {
    return this.stato.fase !== "mattina" && !(this.stato.fase === "sera" && this.tempo >= this.orario.durata);
  }
  get alMomento(): boolean {
    return this.stato.fase === "momento" && this.tempo >= this.orario.momento;
  }
  get faseMia() {
    return faseCrescita(this.stato.giorno);
  }
  /** Sta succedendo qualcosa: finché dura non lo si può spostare. */
  get impegnato(): boolean {
    return this.esito || this.tempo < (this.orario.fineTappa.at(-1) ?? 0);
  }
  get largo() {
    return innerWidth >= 900;
  }

  async avvia() {
    const ok = await this.archivio.avvia();
    let trovato: unknown;
    if (ok) {
      trovato = await this.archivio.leggi().catch(() => undefined);
      if (trovato) {
        try {
          this.salva = apri(trovato);
        } catch (e) {
          if (!(e instanceof SalvataggioNonValido)) throw e;
          await this.archivio.accantona(trovato);
          this.avviso(T.rovinato);
        }
      }
    }
    if (!ok) this.avviso(T.nonSalva, 8000);
    if (this.salva) await this.gioca();
    else this.nascita();
    addEventListener("visibilitychange", () => document.hidden && this.registra());
    ascoltaPrimoTocco();
    addEventListener("pagehide", () => this.registra());
    requestAnimationFrame((t) => this.giro(t));
  }

  nascita() {
    this.vista?.distruggi();
    this.vista = null;
    mostraNascita(this, async (stato) => {
      this.salva = { schema: VERSIONE, stato, prima: null, tempo: 0, audio: this.salva?.audio ?? { effetti: true, musica: true } };
      this.registra();
      await this.gioca();
    });
  }

  /** Costruisce l'impianto di gioco attorno al salvataggio attuale. */
  async gioca() {
    impostaAudio(this.salva!.audio);
    this.scheda = "citta";
    this.extra = null;
    this.esito = false;
    this.pausa = false;
    this.velocita = 1;
    this.vista?.distruggi();
    const citta = h("div", { class: "citta" });
    const contenuto = h("div", { class: "contenuto" });
    this.el = {
      citta,
      barra: h("header", { class: "barra" }),
      nav: h("nav", { class: "nav", "aria-label": T.titolo }),
      contenuto,
      pannello: h("section", { class: "pannello", tabindex: "-1" }, contenuto),
      comandi: h("div", { class: "comandi" }),
      lato: h("div", { class: "lato" }),
      cronaca: h("aside", { class: "cronaca" }),
      porta: h("div", { class: "alla-porta" }),
    };
    const { barra, nav, pannello, comandi, lato, cronaca, porta } = this.el;
    const avvisi = [...this.radice.querySelectorAll(".avviso")];
    svuota(this.radice, citta, lato, comandi, cronaca, pannello, barra, nav, porta, avvisi);
    svuota(lato,
      bottoneIcona(T.corsa.trova, "mirino", () => this.vista?.trova(), "", "trova"),
      bottoneIcona(T.corsa.piu, "piu", () => this.vista?.zoom(1.3)),
      bottoneIcona(T.corsa.meno, "meno", () => this.vista?.zoom(1 / 1.3)));
    this.orario = creaOrario(this.statoScena(), this.stato.giornata);
    this.vista = await this.creaVista(citta);
    this.vista.onTocca = (c) => this.tocco(c);
    this.vista.trova(true);
    this.disegna(true);
    if (this.rete) {
      this.rete.cambia = () => this.disegna();
      this.rete.esito = (a, e) => {
        const nome = this.rete!.altri.get(a)?.nome ?? "";
        if (e === "entra") suona("si");
        else this.avviso(riempi(O.esiti[e], { nome }));
      };
      this.rete.stanzaCambia = (prima, perche) => this.stanzaCambia(prima, perche);
      if (this.rete.stato === "spento") this.rete.avvia(this.stato);
    }
  }

  /** La città usa l'umore del mattino, altrimenti la faccia rivelerebbe come va a finire. */
  private statoScena(): Stato {
    const p = this.salva!.prima;
    return p ? { ...this.stato, umore: p.umore } : this.stato;
  }

  registra() {
    if (!this.salva || !this.archivio.disponibile) return;
    this.salvato = performance.now();
    void this.archivio.scrivi(this.salva).then((ok) => {
      if (!ok) this.avviso(T.nonSalvaPiu, 8000);
    });
  }

  avviso(testo: string, ms = 4000) {
    this.radice.querySelectorAll(".avviso").forEach((x) => x.remove());
    this.radice.append(h("div", { class: "avviso", role: "status" }, testo));
    clearTimeout(this.avvisoTimer);
    this.avvisoTimer = window.setTimeout(() => this.radice.querySelectorAll(".avviso").forEach((x) => x.remove()), ms);
  }

  // ───── Navigazione

  vai(s: Scheda) {
    this.visitaFatta = null;
    this.fuoriDallaStanza();
    this.extra = null;
    this.scheda = s;
    this.disegna(true);
  }
  /** Cambiando pagina si esce anche dalla casa in cui si era. */
  private fuoriDallaStanza() {
    if (this.extra?.tipo === "stanza") this.rete?.esci();
  }
  apriExtra(e: Extra) {
    if (e?.tipo !== "stanza") this.fuoriDallaStanza();
    this.extra = e;
    this.disegna(true);
  }

  // ───── Azioni sul giorno

  // ───── Città online
  private stanzaCambia(prima: Stanza | null, perche?: "padrone") {
    const r = this.rete!, qui = this.extra?.tipo === "stanza";
    if (dentroStanza(r)) {
      if (!qui) this.apriExtra({ tipo: "stanza" });
      else if (!aggiornaStanza(this)) this.disegna(true);
    } else if (qui && prima) {
      this.extra = { tipo: "online" };
      if (perche || !r.stanza) this.avviso(O.chiusa);
      this.disegna(true);
    }
  }
  vaiInStanza() {
    this.rete?.raggiungi();
  }
  lasciaStanza() {
    this.vai("citta");
  }

  /** Un tocco sulla città: di solito apre una scheda, nella giornata libera è una destinazione. */
  private tocco(c: Tocco) {
    if (c.tipo === "giocatore") return this.apriExtra({ tipo: "giocatore", id: c.id });
    if (this.stato.fase === "libera") {
      if (c.tipo === "compagno" && c.id === "io") return this.apriExtra({ tipo: "compagno", id: "io" });
      return this.cammina(c);
    }
    if (c.tipo === "punto") return;
    if (c.tipo !== "casetta") return this.apriExtra({ tipo: c.tipo as "luogo" | "compagno", id: c.id });
    const chi = inquilini(this.stato, c.n)[0];
    if (chi) this.apriExtra({ tipo: "visita", id: chi.id });
  }
  libera() {
    const s = this.salva!;
    s.prima = structuredClone({ ...s.stato, ricordi: [] });
    iniziaLibera(s.stato, CASA_MIA);
    s.tempo = 0;
    this.visitaFatta = null;
    this.tutorial(0);
    this.tutorial(1);
    this.rifaiOrario();
    this.vista?.trova();
  }
  private rifaiOrario() {
    this.orario = creaOrario(this.statoScena(), this.stato.giornata);
    this.registra();
    this.disegna(true);
  }
  cammina(c: Tocco) {
    if (this.stato.fase !== "libera" || this.impegnato) return;
    let p: Punto;
    if (c.tipo === "punto") p = [c.x, c.y];
    else if (c.tipo === "luogo") p = posti(c.id as LuogoId)[0]!;
    else if (c.tipo === "casetta") p = PORTE[c.n]!;
    else {
      const f = this.orario.figura(c.id, this.tempo);
      p = [f.x + 0.9, f.y + 0.3];
    }
    this.versoPorta = c.tipo === "casetta" ? c.n : null;
    this.extra = null;
    this.scheda = "citta";
    vaiVerso(this.stato.giornata!, this.orario, this.tempo, p);
    this.vista?.meta(this.stato.giornata!.libera!.mosse[0]!.a);
    this.vista?.trova();
    suona("tocco");
    this.rifaiOrario();
  }
  agisci(c: { tipo: "luogo"; luogo: LuogoId } | { tipo: "compagno"; id: string }) {
    if (this.impegnato) return;
    if (c.tipo === "luogo") faiQui(this.stato, c.luogo);
    else incontraQui(this.stato, c.id);
    sistemaTappe(this.stato, this.tempo);
    this.vista?.trova();
    this.rifaiOrario();
  }
  dopoVisita(id: string, testo: string, dentro: string[]) {
    this.visitaFatta = { id, testo, dentro };
    if (this.stato.giornata!.libera && !this.stato.giornata!.libera.fine) sistemaTappe(this.stato, this.tempo);
    this.rifaiOrario();
  }
  torna() {
    if (this.impegnato) return;
    finisciLibera(this.stato);
    sistemaTappe(this.stato, this.tempo);
    this.vista?.meta(null);
    this.vista?.trova();
    this.rifaiOrario();
  }
  apriPorta(si: boolean) {
    const id = this.stato.casa.suona;
    rispondiPorta(this.stato, si);
    this.cambiato();
    if (si) this.avviso(riempi(T.porta.entrato, { nome: this.stato.compagni.find((c) => c.id === id)!.nome }));
  }

  bivio(i: number) {
    scegliTrama(this.stato, i);
    this.registra();
    this.inCima();
    this.disegna(true);
  }
  obiettivo(i: number) {
    const s = this.salva!;
    s.prima = structuredClone({ ...s.stato, ricordi: [] });
    scegliObiettivo(s.stato, i);
    s.tempo = 0;
    this.orario = creaOrario(this.statoScena(), s.stato.giornata);
    this.vista?.trova();
    this.tutorial(0);
    this.registra();
    this.disegna(true);
  }
  risposta(i: number) {
    const s = this.salva!;
    s.tempo = this.orario.momento;
    rispondi(s.stato, i);
    if (eLibera(s.stato) && s.stato.giornata!.libera!.fine) sistemaTappe(s.stato, s.tempo);
    this.orario = creaOrario(this.statoScena(), s.stato.giornata);
    this.esito = true;
    this.tutorial(2);
    this.registra();
    this.disegna(true);
  }
  riprendi() {
    this.esito = false;
    this.pausa = false;
    this.disegna(true);
  }
  vaiAllaSera() {
    this.salva!.tempo = this.stato.fase === "momento" ? this.orario.momento : this.orario.durata;
    this.pausa = false;
    this.registra();
    this.disegna(true);
  }
  domani() {
    const s = this.salva!;
    giornoDopo(s.stato);
    this.visitaFatta = null;
    this.vista?.meta(null);
    guardaGiorno(null);
    s.prima = null;
    s.tempo = 0;
    this.scheda = "citta";
    this.extra = null;
    this.orario = creaOrario(s.stato, null);
    this.tutorial(3);
    this.registra();
    this.vista?.trova();
    this.disegna(true);
  }

  silenzio(v: boolean) {
    silenzia(v);
  }
  inCima() {
    this.el.pannello.scrollTop = 0;
  }

  /** Segna come visto il suggerimento n. */
  tutorial(n: number) {
    if (this.stato.tutorial === n) this.stato.tutorial = n + 1;
  }

  /** Dopo un acquisto o una modifica: salva e ridisegna. */
  cambiato() {
    impostaAudio(this.salva!.audio);
    this.registra();
    this.vista?.rinfresca();
    this.disegna(true);
  }

  // ───── Ciclo

  private giro(ora: number) {
    const dt = Math.min(0.1, (ora - this.ultimo) / 1000);
    this.ultimo = ora;
    if (this.salva && this.vista) {
      // Sul telefono un pannello aperto copre la città: la giornata aspetta.
      const coperto = !this.largo && (this.scheda !== "citta" || !!this.extra);
      const corre = this.inGiro && !this.alMomento && !this.esito && !this.pausa && !coperto && this.extra?.tipo !== "visita" && this.extra?.tipo !== "stanza" && !document.hidden;
      if (corre) {
        const limite = this.stato.fase === "libera" ? Infinity : this.stato.fase === "momento" ? this.orario.momento : this.orario.durata;
        this.salva.tempo = Math.min(limite, this.tempo + dt * this.velocita);
        if (this.salva.tempo >= limite) {
          this.scheda = "citta";
          this.extra = null;
          this.registra();
        } else if (ora - this.salvato > 3000) this.registra();
      }
      if (this.stato.fase === "libera" && this.orario.figura("io", this.tempo).passo === null) {
        this.vista.meta(null);
        const n = this.versoPorta;
        this.versoPorta = null;
        const chi = n === null || this.impegnato ? [] : inquilini(this.stato, n);
        if (chi.length === 1) this.apriExtra({ tipo: "visita", id: chi[0]!.id });
      }
      const id = this.inGiro ? this.orario.scena(this.tempo)?.evento.id ?? "" : "";
      if (id && id !== this.suonato && !this.pausa) suona("evento");
      this.suonato = id;
      if (this.rete?.iscritto) {
        const r = this.rete, io = this.orario.figura("io", this.tempo);
        r.passo(this.stato, { x: io.x, y: io.y, dentro: !this.inGiro || dentroStanza(r) }, dt);
        this.vista.altri(r.online.filter((a) => !a.dentro).map((a) => ({ id: a.id, nome: a.nome, dna: a.dna, fase: faseDi(a.giorno), indossa: a.indossa, x: a.vx, y: a.vy, dx: a.dx, dy: a.dy, passo: a.passo, dice: a.gesto ? DICE_GESTO[a.gesto.g] : null })), r.mioGesto ? DICE_GESTO[r.mioGesto.g] : null);
      } else this.vista.altri([], null);
      this.vista.aggiorna(this.statoScena(), this.orario, this.tempo, dt);
      this.disegna();
    }
    requestAnimationFrame((t) => this.giro(t));
  }

  /** Monete visibili: quelle del mattino più ciò che si è già visto succedere. */
  private moneteViste(): number {
    const p = this.salva!.prima, g = this.stato.giornata;
    if (!this.inGiro || !p || !g) return this.stato.monete;
    const fatte = this.orario.fineTappa.filter((t) => this.tempo >= t).length;
    return g.cambiamenti.filter((c) => c.tipo === "monete" && (c.slot < fatte)).reduce((m, c) => m + c.a - c.da, p.monete);
  }

  /** Ridisegna l'interfaccia solo quando cambia qualcosa di visibile. */
  disegna(forza = false) {
    const s = this.stato;
    const scena = this.inGiro ? this.orario.scena(this.tempo) : undefined;
    const viste = this.inGiro ? this.orario.scene.filter((x) => this.tempo >= x.t0).length : -1;
    const monete = this.moneteViste();
    const chiave = [s.giorno, s.fase, this.inGiro, this.alMomento, this.esito, this.scheda, JSON.stringify(this.extra), this.pausa, this.velocita, scena?.evento.id, viste, monete, this.largo, s.tutorial, this.orario.fineTappa.filter((t) => this.tempo >= t).length, chiaveLibera(this), chiaveOnline(this.rete)].join("|");
    if (forza || chiave !== this.chiave) {
      this.chiave = chiave;
      this.disegnaBarra(monete);
      this.disegnaNav();
      this.disegnaPannello();
      this.disegnaComandi();
      this.disegnaCronaca();
      disegnaCampanello(this, this.el.porta);
    }
    const i = this.el.comandi.querySelector<HTMLElement>(".avanzo i");
    if (i) i.style.transform = `scaleX(${this.avanzamento()})`;
  }
  private avanzamento() {
    const { momento, durata, completo } = this.orario;
    return completo ? this.tempo / durata : (this.tempo / momento) * 0.55;
  }

  private disegnaBarra(monete: number) {
    const n = this.noto;
    svuota(this.el.barra,
      h("div", { class: "chi" },
        ritratto(n.io.dna, 44, { espressione: n.umore.tipo, fase: faseCrescita(n.giorno), indossa: n.indossa }),
        h("div", { style: "min-width:0" },
          h("div", { class: "nome" }, n.io.nome),
          h("div", { class: "stato" }, `${riempi(T.giorno, { n: n.giorno })}, ${NOME_UMORE[n.umore.tipo]}`))),
      h("div", { class: "monete", "data-id": "monete", "aria-label": `${monete} ${T.monete}` }, icona("moneta"), String(monete)),
      bottoneIcona(T.impostazioni.titolo, "ingranaggio", () => this.apriExtra(this.extra?.tipo === "impostazioni" ? null : { tipo: "impostazioni" }), "piatto", "impostazioni"));
  }

  private disegnaNav() {
    const attesa = this.scheda !== "citta" && !this.esito && (this.alMomento || this.stato.fase === "mattina" || (this.stato.fase === "sera" && !this.inGiro));
    const fuoco = document.activeElement instanceof HTMLElement && this.el.nav.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    svuota(this.el.nav, SCHEDE.map((v) =>
      h("button", {
        type: "button", "data-id": `nav-${v.id}`, class: v.id === "citta" && attesa ? "punto" : "",
        "aria-current": this.scheda === v.id && this.extra?.tipo !== "impostazioni" ? "page" : undefined, onclick: () => this.vai(v.id),
      }, icona(v.icona), T.nav[v.id])));
    if (fuoco) this.el.nav.querySelector<HTMLElement>(`[data-id="${fuoco}"]`)?.focus();
  }

  private disegnaPannello() {
    const { pannello, contenuto } = this.el;
    let c: HTMLElement | null = null, alto = false, nome = "";
    if (this.extra) {
      const e = this.extra;
      nome = `extra-${JSON.stringify(e)}`;
      c = e.tipo === "impostazioni" ? pannelloImpostazioni(this) : e.tipo === "mete" ? pannelloMete(this) : e.tipo === "visita" ? pannelloVisita(this, e.id) : e.tipo === "online" ? pannelloOnline(this) : e.tipo === "giocatore" ? pannelloGiocatore(this, e.id) : e.tipo === "stanza" ? pannelloStanza(this) : e.tipo === "luogo" ? pannelloLuogo(this, e.id) : e.id === "io" ? pannelloPelosetto(this) : pannelloCompagno(this, e.id);
      alto = e.tipo !== "luogo";
    } else if (this.scheda !== "citta") {
      nome = this.scheda;
      c = SCHEDE.find((v) => v.id === this.scheda)!.vista!(this);
      alto = true;
    } else if (this.esito) [c, nome] = [pannelloEsito(this), "esito"];
    else if (this.stato.fase === "mattina") [c, nome] = [pannelloMattina(this), capitoloOggi(this.stato) && this.stato.trama!.scelta === null ? "bivio" : "mattina"];
    else if (this.alMomento) [c, nome] = [pannelloMomento(this), "momento"];
    else if (this.stato.fase === "sera" && !this.inGiro) [c, nome, alto] = [pannelloSera(this), "sera", true];
    const stesso = nome === this.scrollDi;
    const y = stesso ? pannello.scrollTop : 0;
    // Il fuoco della tastiera resta sullo stesso pulsante dopo un ridisegno.
    const attivo = document.activeElement instanceof HTMLElement && pannello.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    pannello.hidden = !c;
    pannello.classList.toggle("alto", alto);
    this.radice.classList.toggle("coperta", !!c);
    svuota(contenuto, c);
    pannello.scrollTop = y;
    if (!stesso) {
      this.scrollDi = nome;
      if (c) pannello.focus({ preventScroll: true });
    } else if (attivo) pannello.querySelector<HTMLElement>(`[data-id="${attivo}"]`)?.focus({ preventScroll: true });
    this.vista?.margine(!this.largo && c ? pannello.offsetHeight : 0);
  }

  private disegnaComandi() {
    const { comandi } = this.el;
    const g = this.stato.giornata;
    if (!this.inGiro || this.alMomento || this.esito || !g || (!this.largo && (this.scheda !== "citta" || this.extra))) return svuota(comandi);
    if (this.stato.fase === "libera") {
      const f = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.id : null;
      svuota(comandi, comandiLibera(this));
      if (f) comandi.querySelector<HTMLElement>(`[data-id="${f}"]`)?.focus();
      return;
    }
    const sc = this.orario.scena(this.tempo);
    const tappa = this.orario.fineTappa.filter((t) => this.tempo >= t).length;
    const luogo = g.tappe[tappa];
    const testo = sc ? sc.evento.testo : luogo ? riempi(T.corsa.cammina, { luogo: A_LUOGO[luogo] }) : T.corsa.rientra;
    const suggerimento = this.stato.tutorial === 1 ? this.suggerimento(1) : null;
    const attivo = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.id : null;
    svuota(comandi,
      suggerimento,
      h("div", { class: "riga" },
        bottoneIcona(this.pausa ? T.corsa.riprendi : T.corsa.pausa, this.pausa ? "play" : "pausa", () => { this.pausa = !this.pausa; this.disegna(true); }, "", "pausa"),
        (() => {
          const b = bottoneIcona(this.velocita > 1 ? T.corsa.normale : T.corsa.veloce, "veloce", () => { this.velocita = this.velocita > 1 ? 1 : 3; this.disegna(true); }, "", "veloce");
          b.setAttribute("aria-pressed", String(this.velocita > 1));
          return b;
        })(),
        bottone(this.stato.fase === "momento" ? T.corsa.momento : T.corsa.sera, () => this.vaiAllaSera(), { icona: "luna", id: "sera" })),
      h("div", { class: "didascalia" },
        h("div", { class: "sopra" }, `${T.corsa.obiettivo}: ${g.obiettivo.testo}`),
        h("div", { "aria-live": "polite" }, testo),
        h("div", { class: "avanzo" }, h("i"))));
    if (attivo) comandi.querySelector<HTMLElement>(`[data-id="${attivo}"]`)?.focus();
  }

  private disegnaCronaca() {
    if (!this.largo) return svuota(this.el.cronaca);
    const viste = this.orario.scene.filter((x) => this.tempo >= x.t0).reverse();
    svuota(this.el.cronaca, h("div", { style: "display:grid;gap:14px" },
      h("h2", null, riempi(T.corsa.cronaca, { nome: this.stato.io.nome })),
      viste.length ? h("ul", { class: "elenco" }, viste.map((x) => h("li", { class: "scheda", style: "gap:4px" }, h("span", { class: "tenue" }, x.evento.visita ? riempi(T.libera.casa, { nome: this.stato.compagni.find((c) => c.id === x.evento.visita!.id)?.nome ?? "" }) : A_LUOGO[x.evento.luogo][0]!.toUpperCase() + A_LUOGO[x.evento.luogo].slice(1)), x.evento.testo))) : h("p", { class: "tenue" }, T.corsa.cronacaVuota)));
  }

  suggerimento(n: number): HTMLElement | null {
    if (this.stato.tutorial !== n) return null;
    return h("div", { class: "suggerimento" }, h("p", null, T.tutorial[n]), bottone(T.tutorialOk, () => { this.tutorial(n); this.registra(); this.disegna(true); }, { tipo: "piccolo" }));
  }
}
