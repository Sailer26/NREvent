/** Città online: ingresso, chi c'è, il campanello e la stanza condivisa. */
import { CASE } from "../data/negozio";
import { T } from "../data/interfaccia";
import { DICE_GESTO, NOME_GESTO, O } from "../data/online";
import { ART_CASA } from "../data/testi";
import { GESTI } from "../rete/protocollo";
import type { Altro, Rete } from "../rete/rete";
import { postiCasa } from "../sim/case";
import { faseCrescita } from "../sim/giornata";
import { riempi } from "../sim/testo";
import { extraAmici } from "./amici";
import type { App } from "./app";
import { bottone, h, icona, svuota } from "./dom";
import { interno, type Abitante, type Interno } from "./interno";
import { testata } from "./scheda";
import { suona } from "./suoni";
import { ritratto } from "./tele";

/** Il codice che si sta scrivendo sopravvive ai ridisegni. */
let bozza = "", occupato = false;
export const faseDi = faseCrescita;

const daMe = (r: Rete) => r.stanza?.padrone === r.io;
export const dentroStanza = (r: Rete) => !!r.stanza?.dentro.some((x) => x.id === r.io);
const ospitiMiei = (r: Rete) => (daMe(r) ? r.stanza!.dentro.filter((x) => x.id !== r.io).length : 0);

/** Ciò che cambia i pannelli online. Le posizioni no: quelle si vedono in città. */
export const chiaveOnline = (r: Rete | null) => (r ? [r.stato, r.suono, r.suonano, r.visite.length, ospitiMiei(r), [...r.altri.values()].map((a) => a.id + a.online + a.dentro + a.casa.porta + a.nome)].join() : "");

const gesti = (r: Rete) => h("div", { class: "gettoni", role: "group", "aria-label": O.gesti }, GESTI.map((g) => bottone(NOME_GESTO[g], () => { r.gesto(g); suona("tocco"); }, { tipo: "piccolo", id: `gesto-${g}` })));

function azionePorta(r: Rete, a: Altro) {
  if (r.suono === a.id) return h("div", { style: "display:grid;gap:8px" }, h("p", { role: "status" }, riempi(O.suono, { nome: a.nome })), bottone(O.smetti, () => r.smetti(), { tipo: "largo", id: "smetti" }));
  const porta = a.casa.porta;
  return bottone(riempi(!a.online ? O.biglietto : porta === "aperta" ? O.entraDa : O.suona, { nome: a.nome }), () => { suona("tocco"); r.suona(a.id); },
    { tipo: "forte largo", icona: "casa", id: "suona-online", spento: r.stato !== "dentro" || !!r.suono || (a.online && porta === "chiusa") });
}

export function pannelloGiocatore(app: App, id: string): HTMLElement {
  const r = app.rete, a = r?.altri.get(id);
  if (!r || !a) return h("div", { style: "display:grid;gap:14px" }, testata(app, O.titolo), h("p", null, O.chiusa));
  const zona = h("div", { style: "display:grid;gap:8px" });
  const passo0 = () => svuota(zona, bottone(riempi(O.blocca, { nome: a.nome }), () => svuota(zona, h("p", null, O.bloccaSicuro),
    bottone(O.bloccaSi, () => { r.blocca(id); app.apriExtra({ tipo: "online" }); }, { tipo: "pericolo largo", id: "blocca-si" }), bottone(T.annulla, passo0, { tipo: "largo" })), { tipo: "largo", id: "blocca" }));
  passo0();
  return h("div", { style: "display:grid;gap:14px" }, testata(app, a.nome),
    h("div", { class: "scheda", style: "justify-items:center;text-align:center;background:#bfe3d4" }, ritratto(a.dna, 130, { fase: faseDi(a.giorno), indossa: a.indossa, espressione: "felice" }),
      h("p", null, h("b", null, `${riempi(O.giornoN, { n: a.giorno })} · ${a.online ? (a.dentro ? O.aCasa : O.inGiro) : O.assente}`)),
      h("p", { class: "tenue" }, riempi(O.haCasa, { casa: ART_CASA[a.casa.livello]!, porta: O.porta[a.casa.porta].toLowerCase() }))),
    azionePorta(r, a), a.online && h("section", { class: "scheda" }, h("h3", null, O.gesti), gesti(r)), zona,
    bottone(O.titolo, () => app.apriExtra({ tipo: "online" }), { tipo: "largo", icona: "indietro", id: "torna-online" }));
}

export function pannelloOnline(app: App): HTMLElement {
  const r = app.rete!, s = app.stato, corpo = (...x: (HTMLElement | false | null)[]) => h("div", { style: "display:grid;gap:14px" }, testata(app, O.titolo), x);
  const errore = h("p", { class: "errore", role: "alert", "data-id": "errore-online" });
  if (!r.iscritto) {
    const campo = h("input", { class: "campo-testo", id: "invito-online", maxlength: 40, autocomplete: "off", autocapitalize: "characters", spellcheck: "false", "data-id": "invito-online", oninput: () => { bozza = campo.value; errore.textContent = ""; }, onkeydown: (e: KeyboardEvent) => { if (e.key === "Enter") void entra(); } });
    campo.value = bozza;
    const entra = async () => {
      if (occupato || !campo.value.trim()) return;
      occupato = true;
      tasto.disabled = true;
      const e = await r.iscrivi(app.stato, campo.value);
      occupato = false;
      if (e === "ok") {
        bozza = "";
        suona("si");
        return app.disegna(true);
      }
      tasto.disabled = false;
      errore.textContent = O.errori[e];
      suona("no");
    };
    const tasto = bottone(O.entra, () => void entra(), { tipo: "forte largo", id: "entra-online", spento: occupato });
    return corpo(h("p", null, O.spiega), h("section", { class: "scheda" }, h("p", null, O.vedono), h("p", { class: "tenue" }, riempi(O.nome, { nome: s.io.nome }))),
      h("section", { class: "scheda" }, h("label", { for: "invito-online" }, h("b", null, O.invito)), campo, errore, tasto), h("p", { class: "tenue" }, O.privacy));
  }
  const riga = (a: Altro) => h("button", { type: "button", class: "scelta amico", "data-id": `giocatore-${a.id}`, onclick: () => app.apriExtra({ tipo: "giocatore", id: a.id }) }, ritratto(a.dna, 52, { fase: faseDi(a.giorno), indossa: a.indossa }),
    h("span", { class: "cresce" }, h("span", { class: "t" }, a.nome), h("span", { class: "tenue" }, `${a.online ? (a.dentro ? O.aCasa : O.inGiro) : O.assente} · ${O.porta[a.casa.porta]}`)));
  const qui = r.online, prima = [...r.altri.values()].filter((a) => !a.online);
  const lascia = h("section", { class: "scheda" });
  const passo0 = () => svuota(lascia, h("p", { class: "tenue" }, O.lasciaInfo), bottone(O.lascia, () => svuota(lascia, h("p", null, h("b", null, O.lasciaInfo)), errore,
    bottone(O.lasciaSi, async () => {
      const e = await r.lascia();
      if (e === "ok") app.avviso(O.lasciato);
      else errore.textContent = e === "sospeso" ? O.sospeso : O.errori.rete;
    }, { tipo: "pericolo largo", id: "lascia-si" }), bottone(T.annulla, passo0, { tipo: "largo" })), { tipo: "largo", id: "lascia-online" }));
  passo0();
  const n = ospitiMiei(r);
  return corpo(
    h("p", { role: "status", "data-id": "stato-online" }, h("b", null, O.stato[r.stato === "spento" ? "collego" : r.stato])),
    ["altrove", "pieno", "fuori"].includes(r.stato) && r.stato !== "fuori" && bottone(O.riprova, () => r.collega(), { tipo: "forte largo", id: "riprova-online" }),
    n > 0 && bottone(riempi(O.raggiungi, { n }), () => app.vaiInStanza(), { tipo: "verde largo", icona: "casa", id: "raggiungi" }),
    r.visite.length > 0 && h("section", { class: "scheda speciale" }, h("h3", null, O.biglietti), h("ul", { class: "elenco" }, r.visite.slice(0, 8).map((v) => h("li", null, riempi(v.esito === "entrato" ? O.entrato : O.trovato, { nome: v.nome })))), bottone(O.letti, () => r.letto(), { tipo: "piccolo", id: "letti" })),
    r.stato === "dentro" && h("h3", null, riempi(O.adesso, { n: qui.length + 1 })),
    r.stato === "dentro" && (qui.length ? h("div", { class: "scelte" }, qui.map(riga)) : h("p", { class: "scheda" }, O.nessuno)),
    r.stato === "dentro" && h("section", { class: "scheda" }, h("h3", null, O.gesti), gesti(r)),
    prima.length > 0 && h("h3", null, O.prima), prima.length > 0 && h("div", { class: "scelte" }, prima.map(riga)),
    lascia, h("p", { class: "tenue" }, O.privacy));
}

/** La stanza resta la stessa finché cambia solo dove si trovano: così camminano invece di saltare. */
let viva: { chiave: string; i: Interno } | null = null;
const chi = (app: App, r: Rete, id: string): Abitante | null => {
  if (id === r.io) return { id: "io", dna: app.stato.io.dna, fase: app.faseMia, espressione: "felice", indossa: app.stato.indossa };
  const a = r.altri.get(id);
  return a ? { id, dna: a.dna, fase: faseDi(a.giorno), espressione: "felice", indossa: a.indossa } : null;
};
const chiaveStanza = (app: App, r: Rete) => {
  const s = r.stanza!, casa = daMe(r) ? app.stato.casa : r.altri.get(s.padrone)?.casa;
  return JSON.stringify([s.padrone, casa?.livello, casa?.arredi, s.dentro.map((x) => x.id), app.largo]);
};
/** Aggiorna le posizioni senza ridisegnare. Falso se serve un ridisegno. */
export function aggiornaStanza(app: App): boolean {
  const r = app.rete!;
  if (!r.stanza || !viva || viva.chiave !== chiaveStanza(app, r) || !viva.i.el.isConnected) return false;
  for (const x of r.stanza.dentro) viva.i.muovi(x.id === r.io ? "io" : x.id, [x.x, x.y]);
  return true;
}
export function pannelloStanza(app: App): HTMLElement {
  const r = app.rete!, s = r.stanza, mio = daMe(r), padrone = s && r.altri.get(s.padrone);
  if (!s || (!mio && !padrone)) return h("div", { style: "display:grid;gap:14px" }, testata(app, O.titolo), h("p", null, O.chiusa));
  const casa = mio ? app.stato.casa : padrone!.casa;
  const abitanti = s.dentro.map((x) => chi(app, r, x.id)).filter((x) => !!x);
  const i = interno({
    chiave: `vivo-${s.padrone}-${casa.livello}`, livello: casa.livello, arredi: casa.arredi, abitanti, etichetta: mio ? O.stanzaMia : riempi(O.stanza, { nome: padrone!.nome }),
    largo: Math.min(380, Math.max(300, app.largo ? 380 : innerWidth - 32)), bloccato: () => app.avviso(T.casa.bloccato),
    vivo: { posti: Object.fromEntries(s.dentro.map((x) => [x.id === r.io ? "io" : x.id, [x.x, x.y]])), cammina: ([x, y]) => r.cella(x, y), fumetto: (id) => { const g = id === "io" ? r.mioGesto : r.altri.get(id)?.gesto; return g ? DICE_GESTO[g.g] : null; } },
  });
  viva = { chiave: chiaveStanza(app, r), i };
  const max = Math.min(postiCasa(casa.livello), CASE[casa.livello]!.lato ** 2);
  return h("div", { style: "display:grid;gap:14px" }, testata(app, mio ? O.stanzaMia : riempi(O.stanza, { nome: padrone!.nome })),
    h("div", { class: "cornice" }, i.el), h("p", { class: "tenue", "data-id": "posti-stanza" }, riempi(O.posti, { n: s.dentro.length + (mio || s.dentro.some((x) => x.id === s.padrone) ? 0 : 1), max })),
    gesti(r), bottone(mio ? O.torna : O.esci, () => app.lasciaStanza(), { tipo: "forte largo", id: "esci-stanza" }));
}

/** Il campanello compare sopra a tutto: chi aspetta fuori ha solo pochi secondi. */
export function disegnaCampanello(app: App, dove: HTMLElement) {
  const r = app.rete, id = r?.suonano[0], a = id ? r!.altri.get(id) : null;
  if ((dove.dataset.di ?? "") === (a ? id : "")) return;
  dove.dataset.di = a ? id! : "";
  if (!a) return svuota(dove);
  suona("nascita");
  svuota(dove, h("div", { class: "campanello", role: "alertdialog", "aria-label": riempi(O.suonano, { nome: a.nome }) },
    h("div", { class: "fila" }, ritratto(a.dna, 60, { fase: faseDi(a.giorno), indossa: a.indossa }), h("b", { class: "cresce" }, riempi(O.suonano, { nome: a.nome }))),
    h("div", { class: "gettoni" }, bottone(O.apri, () => { r!.rispondi(a.id, true); suona("si"); }, { tipo: "piccolo verde", id: "apri-si" }), bottone(O.noGrazie, () => r!.rispondi(a.id, false), { tipo: "piccolo", id: "apri-no" }))));
}

extraAmici.unshift((app) => {
  const r = app.rete;
  if (!r) return null;
  return h("section", { class: "scheda speciale" }, h("div", { class: "fila" }, icona("citta"), h("h3", { class: "cresce" }, O.titolo)),
    h("p", null, r.iscritto ? (r.stato === "dentro" ? riempi(O.adesso, { n: r.online.length + 1 }) : O.stato[r.stato === "spento" ? "collego" : r.stato]) : O.spiega),
    bottone(r.iscritto ? O.adesso.split(" (")[0]! : O.entra, () => app.apriExtra({ tipo: "online" }), { tipo: "verde largo", id: "apri-online" }));
});
