/** Giornata libera: comandi in basso, elenco dei posti e visite a casa degli altri. */
import { inquilini, indicePorta, intorno } from "../city/libero";
import { primoPosto } from "../sim/partita";
import { T } from "../data/interfaccia";
import { A_LUOGO, NOME_LUOGO } from "../data/testi";
import { ACCOGLIE, ALTRUI, ATTIVITA, RIFIUTA } from "../data/visite";
import { MOBILI } from "../data/negozio";
import { livelloDi, portaDelCompagno, postiCasa, suonaCampanello } from "../sim/case";
import { faiVisita, impedimento, presenzeInCasa, puntataQui, turniLiberi, visitaSerale } from "../sim/giornata";
import { hash, mescola, rng } from "../sim/rng";
import { riempi } from "../sim/testo";
import { capitoloOggi } from "../sim/trame";
import { LUOGHI, type Arredo, type Pelosetto, type Stato } from "../sim/tipi";
import type { App } from "./app";
import { bottone, bottoneIcona, h } from "./dom";
import { interno, type Abitante } from "./interno";
import { testata } from "./scheda";
import { suona } from "./suoni";
import { ritratto } from "./tele";

const noto = (s: Stato, c: Pelosetto) => (s.relazioni[c.id]!.incontrato ? c.nome : T.visita.vicino);

/** Cambia solo quando cambia ciò che si può fare: evita di ridisegnare a ogni passo. */
export const chiaveLibera = (app: App) => (app.stato.fase === "libera" ? JSON.stringify([intorno(app.stato, app.orario, app.tempo), app.orario.figura("io", app.tempo).passo === null, app.impegnato]) : "");

export function comandiLibera(app: App): HTMLElement {
  const s = app.stato, sc = app.orario.scena(app.tempo), v = intorno(s, app.orario, app.tempo);
  const fermo = app.orario.figura("io", app.tempo).passo === null, n = turniLiberi(s), cap = capitoloOggi(s);
  const azioni: HTMLElement[] = [];
  let nota = "";
  if (!app.impegnato && fermo) {
    if (v.luogo) {
      const no = impedimento(s, v.luogo);
      if (no) nota = T.libera.impedito[no];
      else azioni.push(bottone(puntataQui(s, v.luogo) ? T.libera.storia : v.luogo === "casa" ? T.libera.riposa : riempi(T.libera.fai, { luogo: A_LUOGO[v.luogo] }), () => app.agisci({ tipo: "luogo", luogo: v.luogo! }), { tipo: "forte", id: "fai-qui" }));
    }
    if (n > 0) for (const id of v.compagni.slice(0, 2)) azioni.push(bottone(riempi(T.libera.incontra, { nome: noto(s, s.compagni.find((c) => c.id === id)!) }), () => app.agisci({ tipo: "compagno", id }), { tipo: "verde", id: `saluta-${id}` }));
    if (v.casetta !== null) for (const c of inquilini(s, v.casetta)) azioni.push(bottone(riempi(T.libera.porta, { nome: noto(s, c) }), () => app.apriExtra({ tipo: "visita", id: c.id }), { icona: "casa", id: `porta-di-${c.id}` }));
  }
  const testo = sc ? sc.evento.testo : nota || (fermo ? (v.luogo ? riempi(T.libera.qui, { luogo: A_LUOGO[v.luogo] }) : T.libera.strada) : T.libera.cammina);
  return h("div", { class: "libera" },
    azioni.length > 0 && h("div", { class: "riga azioni" }, azioni),
    h("div", { class: "riga" },
      bottone(T.libera.posti, () => app.apriExtra({ tipo: "mete" }), { icona: "mirino", id: "mete" }),
      (() => {
        const b = bottoneIcona(app.velocita > 1 ? T.corsa.normale : T.corsa.veloce, "veloce", () => { app.velocita = app.velocita > 1 ? 1 : 3; app.disegna(true); }, "", "veloce");
        b.setAttribute("aria-pressed", String(app.velocita > 1));
        return b;
      })(),
      bottone(T.libera.torna, () => app.torna(), { icona: "luna", id: "torna", spento: app.impegnato })),
    h("div", { class: "didascalia" },
      h("div", { class: "sopra" }, n > 0 ? riempi(T.libera.turni, { n }) : T.libera.finiti),
      h("div", { "aria-live": "polite" }, testo),
      !sc && !s.giornata!.tappe.length && h("div", { class: "sopra" }, cap ? riempi(T.libera.storiaStasera, { luogo: A_LUOGO[cap.cap.luogo] }) : T.libera.comeSi)));
}

/** Tutte le destinazioni in un elenco: serve anche a chi usa la tastiera. */
export function pannelloMete(app: App): HTMLElement {
  const s = app.stato, presenti = presenzeInCasa(s);
  const riga = (id: string, testo: string, nota: string, f: () => void, figura?: HTMLElement) => h("button", { type: "button", class: "scelta amico", "data-id": id, onclick: f }, figura, h("span", { class: "cresce" }, h("span", { class: "t" }, testo), nota && h("span", { class: "tenue" }, nota)));
  return h("div", { style: "display:grid;gap:14px" }, testata(app, T.libera.posti),
    h("h3", null, T.libera.postiLuoghi),
    h("div", { class: "scelte" }, LUOGHI.map((l) => {
      const no = impedimento(s, l);
      return riga(`meta-${l}`, NOME_LUOGO[l], puntataQui(s, l) ? T.libera.storia : no ? T.libera.impedito[no] : "", () => app.cammina({ tipo: "luogo", id: l }));
    })),
    h("h3", null, T.libera.postiCase),
    h("div", { class: "scelte" }, s.compagni.map((c) => riga(`meta-casa-${c.id}`, riempi(T.libera.casa, { nome: noto(s, c) }), presenti[c.id] ? T.libera.inCasa : T.libera.fuori,
      () => app.cammina({ tipo: "casetta", n: indicePorta(s, c.id) }), ritratto(c.dna, 48)))));
}

/** I mobili di un compagno: sempre gli stessi finché non cambia casa. */
export function arrediDi(s: Stato, c: Pelosetto): Arredo[] {
  const livello = livelloDi(s, c), r = rng(c.dna.seme, "arredi", livello);
  const finta = { casa: { livello, arredi: [] as Arredo[] } } as unknown as Stato;
  const mazzo = mescola(r, MOBILI.filter((m) => m.casa <= livello)).slice(0, 4 + livello * 2);
  mazzo.forEach((m, uid) => {
    const p = primoPosto(finta, m.id);
    if (p) finta.casa.arredi.push({ uid, tipo: m.id, ...p });
  });
  return finta.casa.arredi;
}

export function pannelloVisita(app: App, id: string): HTMLElement {
  const s = app.stato, c = s.compagni.find((x) => x.id === id);
  if (!c) return testata(app, T.visita.ignoto);
  const fatta = app.visitaFatta?.id === id ? app.visitaFatta : null;
  const presenti = presenzeInCasa(s), dentro = fatta?.dentro ?? presenti[id], v = s.visite[id]?.giorno === s.giorno ? s.visite[id] : null;
  const sera = s.fase === "sera" && !app.inGiro, livello = livelloDi(s, c), max = postiCasa(livello);
  const nome = noto(s, c), testa = testata(app, riempi(T.libera.casa, { nome }));
  const corpo = (...x: (HTMLElement | false | null)[]) => h("div", { style: "display:grid;gap:14px" }, testa, x);
  const facciata = h("div", { class: "fila" }, ritratto(c.dna, 84, { espressione: v?.risposta === "rifiuta" ? "imbarazzato" : v?.risposta === "entra" ? "felice" : "neutro" }));
  if (!dentro) {
    const ospite = Object.entries(presenti).find(([p, x]) => p !== id && x.includes(id))?.[0];
    return corpo(h("p", null, ospite ? riempi(T.visita.daUnAltro, { nome, altro: noto(s, s.compagni.find((x) => x.id === ospite)!) }) : riempi(T.visita.assente, { nome })));
  }
  const porta = portaDelCompagno(s, c);
  // Fuori dalla giornata libera e dalla sera la porta si può solo guardare.
  const vicino = sera || (s.fase === "libera" && intorno(s, app.orario, app.tempo).casetta === indicePorta(s, id));
  if (!vicino) return corpo(facciata, h("p", null, T.visita.lontano));
  if (!fatta && !v?.fatta) {
    if (sera && visitaSerale(s)) return corpo(facciata, h("p", null, T.visita.stasera));
    if (!sera && turniLiberi(s) <= 0) return corpo(facciata, h("p", null, T.visita.turniFiniti));
  }
  if (!v) return corpo(facciata, h("p", null, ALTRUI[porta]),
    porta !== "chiusa" && bottone(porta === "aperta" ? T.visita.entra : T.visita.suona, () => {
      suona(suonaCampanello(s, id) === "entra" ? "si" : "tocco");
      app.registra();
      app.disegna(true);
    }, { tipo: "forte largo", id: "suona" }));
  const frase = (l: readonly string[]) => l[hash(s.giorno, id) % l.length]!;
  if (v.risposta !== "entra") return corpo(facciata, h("p", { class: "racconto" }, v.risposta === "chiusa" ? ALTRUI.chiusa : frase(RIFIUTA)), h("p", { class: "tenue" }, T.visita.dopo));
  if (v.fatta && !fatta) return corpo(facciata, h("p", null, T.visita.fatta));
  const abitanti: Abitante[] = [
    { id: "io", dna: s.io.dna, fase: app.faseMia, espressione: "felice", indossa: s.indossa },
    ...dentro.map((x) => s.compagni.find((k) => k.id === x)!).map((k) => ({ id: k.id, dna: k.dna, fase: 1 + (k.dna.seme % 2), espressione: "neutro" as const })),
  ];
  const { el } = interno({ chiave: `casa-${id}-${livello}`, livello, arredi: arrediDi(s, c), abitanti, largo: Math.min(380, Math.max(300, app.largo ? 380 : innerWidth - 32)), etichetta: riempi(T.libera.casa, { nome }), bloccato: () => app.avviso(T.casa.bloccato) });
  return corpo(
    h("p", { class: "racconto" }, fatta ? fatta.testo : frase(ACCOGLIE)),
    h("div", { class: "cornice" }, el),
    h("p", { class: "tenue" }, `${riempi(T.visita.dentro, { n: dentro.length + 1, max })}. ${T.visita.mossa}`),
    !fatta && h("h3", null, T.visita.cosa),
    !fatta && h("div", { class: "scelte" }, ATTIVITA.map((a, i) => h("button", {
      type: "button", class: "scelta", disabled: s.monete < a.costo, "data-id": `attivita-${i}`,
      onclick: () => {
        const e = faiVisita(s, id, i, indicePorta(s, id));
        suona(e.ok ? "si" : "tocco");
        app.dopoVisita(id, e.testo, dentro);
      },
    }, h("span", { class: "t" }, a.testo), a.costo > 0 && h("span", { class: "dove" }, riempi(T.visita.costa, { n: a.costo }))))),
    bottone(T.visita.esci, () => app.vai("citta"), { tipo: fatta ? "forte largo" : "largo", id: "esci" }));
}
