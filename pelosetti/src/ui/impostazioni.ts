import { T } from "../data/interfaccia";
import { O } from "../data/online";
import { apri, SalvataggioNonValido } from "../save/salvataggio";
import { riempi } from "../sim/testo";
import type { App } from "./app";
import { bottone, h, svuota } from "./dom";
import { testata } from "./scheda";

export function scaricaFile(b: Blob, nome: string) {
  const url = URL.createObjectURL(b);
  const a = h("a", { href: url, download: nome });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export const nomeFile = (s: string) => s.normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "pelosetto";

export function pannelloImpostazioni(app: App): HTMLElement {
  const s = app.salva!;
  const interruttore = (chi: "effetti" | "musica") => h("div", { class: "fila" }, h("b", { class: "cresce", id: `et-${chi}` }, T.impostazioni[chi]),
    h("div", { class: "spunta", style: "width:150px", role: "group", "aria-labelledby": `et-${chi}` }, [true, false].map((v) =>
      h("button", { type: "button", "aria-pressed": s.audio[chi] === v, "data-id": `${chi}-${v}`, onclick: () => { s.audio[chi] = v; app.cambiato(); } }, v ? "Sì" : "No"))));
  const errore = h("p", { class: "errore", role: "alert" });
  const file = h("input", {
    type: "file", accept: ".json,application/json", class: "nascosto", tabindex: "-1", "aria-hidden": "true", "data-id": "file-importa",
    onchange: async () => {
      const f = file.files?.[0];
      file.value = "";
      if (!f) return;
      try {
        let x: unknown;
        try {
          x = JSON.parse(await f.text());
        } catch {
          throw new SalvataggioNonValido("Questo file non è un salvataggio di Pelosetti.");
        }
        const nuovo = apri(x);
        svuota(zona, h("p", null, T.impostazioni.importaSicuro),
          bottone(T.impostazioni.importaSi, async () => { app.salva = nuovo; app.registra(); await app.gioca(); app.avviso(T.impostazioni.importato); }, { tipo: "pericolo largo", id: "importa-si" }),
          bottone(T.annulla, () => app.disegna(true), { tipo: "largo" }));
      } catch (e) {
        if (!(e instanceof SalvataggioNonValido)) throw e;
        errore.textContent = e.message;
      }
    },
  });
  const zona = h("section", { class: "scheda" },
    h("p", { class: "tenue" }, T.impostazioni.esportaInfo),
    bottone(T.impostazioni.esporta, () => scaricaFile(new Blob([JSON.stringify(s)], { type: "application/json" }), `${nomeFile(s.stato.io.nome)}-giorno-${s.stato.giorno}.json`), { icona: "scarica", tipo: "largo", id: "esporta" }),
    bottone(T.impostazioni.importa, () => file.click(), { icona: "condividi", tipo: "largo" }), file, errore);
  const nuova = h("section", { class: "scheda" });
  const passo0 = () => svuota(nuova, bottone(T.impostazioni.nuova, passo1, { tipo: "largo", id: "nuova" }));
  const passo1 = () => svuota(nuova, h("h3", null, T.impostazioni.nuova1), bottone(T.impostazioni.nuova1si, passo2, { tipo: "largo", id: "nuova-1" }), bottone(T.annulla, passo0, { tipo: "largo" }));
  const passo2 = () => svuota(nuova, h("p", null, h("b", null, riempi(T.impostazioni.nuova2, { nome: s.stato.io.nome }))),
    bottone(T.annulla, passo0, { tipo: "largo" }),
    bottone(T.impostazioni.nuova2si, async () => { await app.archivio.cancella(); app.nascita(); }, { tipo: "pericolo largo", id: "nuova-2" }));
  passo0();
  return h("div", { style: "display:grid;gap:14px" }, testata(app, T.impostazioni.titolo),
    h("section", { class: "scheda" }, interruttore("effetti"), interruttore("musica")), zona, nuova, h("p", { class: "tenue" }, app.rete?.iscritto ? O.privacy : T.impostazioni.privacy));
}
