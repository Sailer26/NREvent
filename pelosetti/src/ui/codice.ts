import { T } from "../data/interfaccia";
import { creaCodice, leggiCodice } from "../save/codice";
import { aggiungiVisitatore, MAX_VISITATORI } from "../sim/partita";
import { riempi } from "../sim/testo";
import { extraAmici } from "./amici";
import type { App } from "./app";
import { bottone, h } from "./dom";
import { suona } from "./suoni";
import { ritratto } from "./tele";

/** Quello che si sta incollando sopravvive ai ridisegni. */
let bozza = "";

function sezione(app: App): HTMLElement {
  const s = app.noto, io = s.io, codice = creaCodice(io);
  const visitatori = s.compagni.filter((c) => c.visitatore);
  const mio = h("textarea", { class: "campo-testo", readonly: true, rows: 4, "aria-label": riempi(T.codice.mioCodice, { nome: io.nome }), "data-id": "mio-codice", onfocus: () => mio.select() });
  mio.value = codice;
  const copia = async () => {
    try {
      await navigator.clipboard.writeText(codice);
    } catch {
      // Aprendo il file con un doppio clic gli appunti moderni possono mancare.
      mio.select();
      if (!document.execCommand("copy")) return;
    }
    suona("si");
    app.avviso(T.codice.copiato);
  };
  const errore = h("p", { class: "errore", role: "alert", "data-id": "errore-codice" });
  const campo = h("textarea", { class: "campo-testo", rows: 4, placeholder: "PELO1.…", "aria-label": T.codice.incolla, autocomplete: "off", autocapitalize: "off", spellcheck: "false", "data-id": "incolla", oninput: () => { bozza = campo.value; errore.textContent = ""; } });
  campo.value = bozza;
  const invita = () => {
    const r = leggiCodice(campo.value);
    const esito = r.ok ? aggiungiVisitatore(app.stato, r.pelosetto) : r.errore;
    if (esito !== "ok" || !r.ok) {
      errore.textContent = T.codice.errori[esito as keyof typeof T.codice.errori];
      suona("no");
      return;
    }
    bozza = "";
    suona("nascita");
    app.cambiato();
    app.avviso(riempi(T.codice.arrivato, { nome: r.pelosetto.nome }));
  };
  return h("section", { class: "scheda" }, h("h3", null, T.codice.titolo),
    h("p", null, riempi(T.codice.spiega, { nome: io.nome })), mio,
    h("div", { class: "gettoni" }, bottone(T.codice.copia, () => void copia(), { icona: "copia", tipo: "piccolo", id: "copia-codice" }),
      "share" in navigator && bottone(T.codice.invia, () => { navigator.share({ text: codice }).catch(() => {}); }, { icona: "condividi", tipo: "piccolo" })),
    h("h3", { style: "margin-top:8px" }, T.codice.ricevi), h("p", { class: "tenue" }, T.codice.copiaMomento), campo, errore,
    bottone(T.codice.invita, invita, { tipo: "verde largo", id: "invita", spento: app.inGiro }),
    app.inGiro && h("p", { class: "tenue" }, T.codice.errori["in-giro"]),
    h("p", { class: "tenue" }, riempi(T.codice.visitatori, { n: visitatori.length, max: MAX_VISITATORI })),
    visitatori.length > 0 && h("div", { class: "gettoni" }, visitatori.map((c) => h("button", { type: "button", class: "btn piccolo", "data-id": `visitatore-${c.id}`, onclick: () => app.apriExtra({ tipo: "compagno", id: c.id }) }, ritratto(c.dna, 32), c.nome))));
}
extraAmici.push(sezione);
