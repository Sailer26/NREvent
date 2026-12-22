import { creaOrario, type Orario } from "../city/orario";
import type { Vista } from "../city/vista";
import { T } from "../data/interfaccia";
import { A_LUOGO, NOME_UMORE } from "../data/testi";
import { apri, Archivio, SalvataggioNonValido, type Salvataggio } from "../save/salvataggio";
import { faseCrescita, giornoDopo, rispondi, scegliObiettivo } from "../sim/giornata";
import { VERSIONE } from "../sim/partita";
import { capitoloOggi, scegliTrama } from "../sim/trame";
import { riempi } from "../sim/testo";
import type { Stato } from "../sim/tipi";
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
type Extra = { tipo: "luogo"; id: string } | { tipo: "compagno"; id: string } | { tipo: "impostazioni" } | null;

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
  vista: Vista | null = null;
  orario!: Orario;
  scheda: Scheda = "citta";
  extra: Extra = null;
  pausa = false;
  velocita = 1;
  /** Il risultato della risposta, mostrato prima di riprendere. */
  esito = false;
  private ultimo = 0;
  private salvato = 0;
  private el!: Record<"citta" | "barra" | "nav" | "pannello" | "contenuto" | "comandi" | "lato" | "cronaca", HTMLElement>;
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
    };
    const { barra, nav, pannello, comandi, lato, cronaca } = this.el;
    const avvisi = [...this.radice.querySelectorAll(".avviso")];
    svuota(this.radice, citta, lato, comandi, cronaca, pannello, barra, nav, avvisi);
    svuota(lato,
      bottoneIcona(T.corsa.trova, "mirino", () => this.vista?.trova(), "", "trova"),
      bottoneIcona(T.corsa.piu, "piu", () => this.vista?.zoom(1.3)),
      bottoneIcona(T.corsa.meno, "meno", () => this.vista?.zoom(1 / 1.3)));
    this.orario = creaOrario(this.statoScena(), this.stato.giornata);
    this.vista = await this.creaVista(citta);
    this.vista.onTocca = (c) => this.apriExtra(c);
    this.vista.trova(true);
    this.disegna(true);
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
    this.extra = null;
    this.scheda = s;
    this.disegna(true);
  }
  apriExtra(e: Extra) {
    this.extra = e;
    this.disegna(true);
  }

  // ───── Azioni sul giorno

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
      const corre = this.inGiro && !this.alMomento && !this.esito && !this.pausa && !coperto && !document.hidden;
      if (corre) {
        const limite = this.stato.fase === "momento" ? this.orario.momento : this.orario.durata;
        this.salva.tempo = Math.min(limite, this.tempo + dt * this.velocita);
        if (this.salva.tempo >= limite) {
          this.scheda = "citta";
          this.extra = null;
          this.registra();
        } else if (ora - this.salvato > 3000) this.registra();
      }
      const id = this.inGiro ? this.orario.scena(this.tempo)?.evento.id ?? "" : "";
      if (id && id !== this.suonato && !this.pausa) suona("evento");
      this.suonato = id;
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
    const chiave = [s.giorno, s.fase, this.inGiro, this.alMomento, this.esito, this.scheda, JSON.stringify(this.extra), this.pausa, this.velocita, scena?.evento.id, viste, monete, this.largo, s.tutorial, this.orario.fineTappa.filter((t) => this.tempo >= t).length].join("|");
    if (forza || chiave !== this.chiave) {
      this.chiave = chiave;
      this.disegnaBarra(monete);
      this.disegnaNav();
      this.disegnaPannello();
      this.disegnaComandi();
      this.disegnaCronaca();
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
      c = e.tipo === "impostazioni" ? pannelloImpostazioni(this) : e.tipo === "luogo" ? pannelloLuogo(this, e.id) : e.id === "io" ? pannelloPelosetto(this) : pannelloCompagno(this, e.id);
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
      viste.length ? h("ul", { class: "elenco" }, viste.map((x) => h("li", { class: "scheda", style: "gap:4px" }, h("span", { class: "tenue" }, A_LUOGO[x.evento.luogo][0]!.toUpperCase() + A_LUOGO[x.evento.luogo].slice(1)), x.evento.testo))) : h("p", { class: "tenue" }, T.corsa.cronacaVuota)));
  }

  suggerimento(n: number): HTMLElement | null {
    if (this.stato.tutorial !== n) return null;
    return h("div", { class: "suggerimento" }, h("p", null, T.tutorial[n]), bottone(T.tutorialOk, () => { this.tutorial(n); this.registra(); this.disegna(true); }, { tipo: "piccolo" }));
  }
}
