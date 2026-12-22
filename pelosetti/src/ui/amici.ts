import { indicePorta } from "../city/libero";
import { T } from "../data/interfaccia";
import { A_LUOGO, NOME_STATO } from "../data/testi";
import { descrivi } from "../sim/carattere";
import { abitudini } from "../sim/giornata";
import { rimuoviVisitatore } from "../sim/partita";
import { statoRelazione, type StatoRel } from "../sim/relazioni";
import { riempi } from "../sim/testo";
import type { Espressione, Pelosetto, Relazione } from "../sim/tipi";
import type { App } from "./app";
import { bottone, h, icona, segno, svuota } from "./dom";
import { testata } from "./scheda";
import { ritratto, vivo } from "./tele";

let ordine: "relazione" | "cambiamento" = "relazione";

const FACCIA: Record<StatoRel, Espressione> = { nemico: "arrabbiato", antipatico: "arrabbiato", conoscente: "neutro", amico: "felice", migliore: "felice", ignoto: "neutro" };
const variazione = (r: Relazione, mattina: boolean) => h("span", { class: `valore ${r.oggi > 0 ? "su" : r.oggi < 0 ? "giu" : "tenue"}` }, riempi(mattina ? T.amici.ieri : T.amici.oggi, { n: segno(r.oggi) }));

/** Barra da −100 a 100 con lo zero al centro. */
const barra = (r: Relazione, nome: string) => h("div", { class: `metro centro rel ${r.punti < 0 ? "sotto" : ""}`, role: "meter", "aria-valuemin": -100, "aria-valuemax": 100, "aria-valuenow": r.punti, "aria-label": nome },
  h("i", { style: `left:${Math.min(50, 50 + r.punti / 2)}%;width:${Math.abs(r.punti) / 2}%` }));

export function pannelloAmici(app: App): HTMLElement {
  const s = app.noto;
  const noti = s.compagni.filter((c) => s.relazioni[c.id]!.incontrato);
  const ignoti = s.compagni.filter((c) => !s.relazioni[c.id]!.incontrato);
  const r = (c: Pelosetto) => s.relazioni[c.id]!;
  noti.sort((a, b) => (ordine === "relazione" ? r(b).punti - r(a).punti : Math.abs(r(b).oggi) - Math.abs(r(a).oggi) || r(b).oggi - r(a).oggi) || a.nome.localeCompare(b.nome));
  return h("div", { style: "display:grid;gap:14px" }, testata(app, T.amici.titolo),
    noti.length > 1 && h("div", { style: "display:grid;gap:4px" }, h("span", { class: "tenue", id: "et-ordine" }, T.amici.ordina),
      h("div", { class: "spunta", role: "group", "aria-labelledby": "et-ordine" }, (["relazione", "cambiamento"] as const).map((o) =>
        h("button", { type: "button", "aria-pressed": ordine === o, "data-id": `ordina-${o}`, onclick: () => { ordine = o; app.disegna(true); } }, o === "cambiamento" && s.fase === "mattina" ? T.amici.cambiamentoIeri : T.amici[o])))),
    !noti.length && h("p", { class: "scheda" }, T.amici.vuoto),
    h("ul", { class: "elenco" }, noti.map((c) => {
      const x = r(c), st = statoRelazione(x);
      return h("li", null, h("button", { type: "button", class: "scelta amico", "data-id": `amico-${c.id}`, onclick: () => app.apriExtra({ tipo: "compagno", id: c.id }) },
        ritratto(c.dna, 64, { espressione: FACCIA[st] }),
        h("span", { class: "cresce" },
          h("span", { class: "cambio" }, h("span", { class: "t" }, c.nome), h("span", { class: "valore" }, segno(x.punti))),
          h("span", { class: "cambio" }, h("span", { class: `stato-${st}` }, NOME_STATO[st], c.visitatore ? ` · ${T.amici.visitatore}` : ""), variazione(x, s.fase === "mattina")),
          x.motivo && h("span", { class: "tenue" }, x.motivo))));
    })),
    ignoti.length > 0 && h("section", { class: "scheda" }, h("h3", null, riempi(T.amici.daConoscere, { n: ignoti.length })),
      h("div", { class: "gettoni" }, ignoti.map((c) => h("button", { type: "button", class: "ignoto", "aria-label": T.amici.ignoto, "data-id": `amico-${c.id}`, onclick: () => app.apriExtra({ tipo: "compagno", id: c.id }) }, ritratto(c.dna, 52))))),
    extraAmici.map((f) => f(app)));
}
/** Sezioni in fondo alla lista: il codice amico. */
export const extraAmici: ((app: App) => HTMLElement | null)[] = [];

export function pannelloCompagno(app: App, id: string): HTMLElement {
  const s = app.noto;
  const c = s.compagni.find((x) => x.id === id);
  if (!c) return testata(app, T.amici.titolo);
  const r = s.relazioni[id]!, st = statoRelazione(r);
  const [a, b] = abitudini(c);
  const indietro = bottone(T.amici.indietro, () => app.vai("amici"), { tipo: "largo", icona: "indietro", id: "tutti-amici" });
  const addio = h("div", { style: "display:grid;gap:8px" });
  const passo0 = () => svuota(addio, bottone(T.amici.rimuovi, () => svuota(addio, h("p", null, T.amici.rimuoviSicuro),
    bottone(T.amici.rimuoviSi, () => { if (rimuoviVisitatore(app.stato, id)) { app.vai("amici"); app.cambiato(); } }, { tipo: "pericolo largo", id: "rimuovi-si" }),
    bottone(T.annulla, passo0, { tipo: "largo" })), { tipo: "largo", spento: app.inGiro, id: "rimuovi" }));
  passo0();
  const congedo = c.visitatore && h("section", { class: "scheda" }, h("div", { class: "fila" }, icona("segnalibro"), h("h3", null, st === "ignoto" ? `${c.nome}, ${T.amici.visitatore.toLowerCase()}` : T.amici.visitatore)), h("p", { class: "tenue" }, T.amici.visitatoreInfo), addio);
  return h("div", { style: "display:grid;gap:14px" },
    testata(app, st === "ignoto" ? T.amici.ignoto : c.nome),
    h("div", { class: "scheda", style: "justify-items:center;text-align:center;background:#bfe3d4" }, vivo(c.dna, 200, 150, { espressione: FACCIA[st] }),
      st === "ignoto" ? h("p", null, riempi(T.amici.ignotoInfo, { a: A_LUOGO[a] })) : [h("p", null, h("b", null, descrivi(c.carattere, c.tratti))), h("p", null, riempi(T.amici.abitudini, { a: A_LUOGO[a], b: A_LUOGO[b] }))]),
    st !== "ignoto" && h("section", { class: "scheda" },
      h("div", { class: "cambio" }, h("h3", { class: `stato-${st}` }, NOME_STATO[st]), h("span", { class: "valore" }, segno(r.punti))),
      barra(r, c.nome), h("div", { class: "cambio" }, h("span", { class: "tenue" }, r.motivo), variazione(r, s.fase === "mattina"))),
    st !== "ignoto" && h("section", { class: "scheda" }, h("h3", null, T.amici.episodi),
      r.episodi.length ? h("ul", { class: "elenco" }, r.episodi.map((e) => h("li", { class: "cambio" }, h("div", null, h("span", { class: "tenue" }, riempi(T.amici.giornoN, { n: e.giorno })), e.testo), h("span", { class: `valore ${e.delta > 0 ? "su" : e.delta < 0 ? "giu" : ""}` }, segno(e.delta)))))
        : h("p", { class: "tenue" }, T.amici.nessunEpisodio)),
    app.stato.fase === "libera" ? bottone(T.visita.vai, () => app.cammina({ tipo: "casetta", n: indicePorta(app.stato, id) }), { tipo: "largo", icona: "casa", id: "vai-casa" })
      : app.stato.fase === "sera" && !app.inGiro && bottone(T.visita.vai, () => app.apriExtra({ tipo: "visita", id }), { tipo: "largo", icona: "casa", id: "vai-casa" }),
    congedo,
    indietro);
}
