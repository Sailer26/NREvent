/** Opere, guardaroba e reputazione nella scheda del pelosetto. */
import { TRAME } from "../data/storie";
import { T } from "../data/interfaccia";
import { NOME_ABILITA } from "../data/testi";
import type { Ctx } from "../pet/disegno";
import { tono } from "../pet/dna";
import { vestito } from "../sim/economia";
import { faseCrescita } from "../sim/giornata";
import { indossa, regalaOpera, valoreOpera, vendiOpera } from "../sim/partita";
import { riempi } from "../sim/testo";
import { N_FINALI } from "../sim/trame";
import type { Abilita, Stato } from "../sim/tipi";
import type { App } from "./app";
import { bottone, h, svuota } from "./dom";
import { extraScheda } from "./scheda";
import { suona } from "./suoni";
import { ritratto, tela } from "./tele";

const METALLO = { 3: "#c98a4f", 6: "#b8c4cf", 9: "#ffc53d" } as Record<number, string>;

/** Un piccolo premio diverso per ogni abilità, sul piedistallo del suo livello. */
export function disegnaOpera(c: Ctx, a: Abilita, livello: number): void {
  const pieno = (col: string, w = 2) => {
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = "#4a2b3d";
    c.lineWidth = w;
    c.lineJoin = "round";
    c.stroke();
  };
  const r = (x: number, y: number, w: number, h2: number, q: number, col: string) => { c.beginPath(); c.roundRect(x, y, w, h2, q); pieno(col); };
  const base = METALLO[livello] ?? "#c98a4f";
  r(-24, 20, 48, 10, 3, tono(base, -0.15));
  r(-18, 13, 36, 8, 2, base);
  switch (a) {
    case "studio": r(-17, -20, 32, 33, 3, "#2f7f86"); r(-13, -20, 28, 28, 2, "#fff4dc"); r(-17, -20, 28, 28, 3, "#3f9aa2"); r(-11, -13, 16, 6, 1, "#ffd968"); break;
    case "cucina": c.beginPath(); c.arc(0, -2, 19, Math.PI, 0); pieno("#f0b45a"); for (const x of [-9, 0, 9]) { c.beginPath(); c.arc(x, -9 - (x ? 0 : 5), 3.5, 0, 7); pieno("#d9483b", 1.4); } r(-22, -3, 44, 7, 3, "#d98a3d"); c.beginPath(); c.moveTo(-17, 4); c.lineTo(17, 4); c.lineTo(13, 13); c.lineTo(-13, 13); c.closePath(); pieno("#8fb7e0"); break;
    case "costruzione": r(-14, -8, 28, 21, 1, "#e2a467"); c.beginPath(); c.moveTo(-20, -7); c.lineTo(0, -26); c.lineTo(20, -7); c.closePath(); pieno("#d1451d"); c.beginPath(); c.arc(0, 2, 6, 0, 7); pieno("#4a2b3d"); break;
    case "orto": for (const [x, w] of [[-11, 9], [11, 9], [0, 11]] as const) { c.beginPath(); c.ellipse(x, -1, w, 14, 0, 0, 7); pieno("#ef8f2f"); } c.beginPath(); c.moveTo(-3, -13); c.quadraticCurveTo(-2, -22, 6, -24); c.lineTo(8, -20); c.quadraticCurveTo(3, -19, 3, -13); c.closePath(); pieno("#4c8a3d"); break;
    case "musica": r(-16, -23, 32, 36, 2, "#fffaf0"); c.beginPath(); c.moveTo(-5, 4); c.lineTo(-5, -14); c.lineTo(8, -17); c.lineTo(8, 0); c.stroke(); for (const [x, y] of [[-8, 4], [5, 1]] as const) { c.beginPath(); c.ellipse(x, y, 4.5, 3.5, -0.3, 0, 7); pieno("#7a3fa0", 1.2); } break;
    case "sport": c.lineWidth = 4; c.strokeStyle = "#4a2b3d"; for (const v of [-1, 1]) { c.beginPath(); c.arc(v * 14, -13, 7, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(-14, -23); c.lineTo(14, -23); c.quadraticCurveTo(13, 1, 3, 4); c.lineTo(3, 13); c.lineTo(-3, 13); c.lineTo(-3, 4); c.quadraticCurveTo(-13, 1, -14, -23); pieno(tono(base, 0.2)); break;
  }
}

function opere(app: App, s: Stato): HTMLElement {
  const fermo = app.inGiro;
  return h("section", { class: "scheda" }, h("h3", null, T.scheda.opere),
    !s.opere.length && h("p", { class: "tenue" }, T.scheda.opereVuoto),
    s.opere.length > 0 && h("ul", { class: "elenco" }, s.opere.map((o) => {
      const { el, ctx } = tela(64, 64, "ritratto");
      ctx.translate(32, 31);
      disegnaOpera(ctx, o.abilita, o.livello);
      const azioni = h("div", { class: "gettoni" });
      const chiudi = () => svuota(azioni,
        bottone(riempi(T.scheda.vendi, { n: valoreOpera(s, o.id) }), () => { if (vendiOpera(app.stato, o.id)) { suona("monete"); app.cambiato(); } }, { tipo: "piccolo", spento: fermo, id: `vendi-${o.id}` }),
        bottone(T.scheda.regala, regala, { tipo: "piccolo", spento: fermo, id: `regala-${o.id}` }));
      const regala = () => {
        const noti = s.compagni.filter((c) => s.relazioni[c.id]!.incontrato);
        svuota(azioni, h("p", null, noti.length ? riempi(T.scheda.regalaA, { opera: o.nome }) : T.scheda.nessunAmico),
          noti.map((c) => h("button", { type: "button", class: "btn piccolo", "data-id": `a-${c.id}`, onclick: () => { if (regalaOpera(app.stato, o.id, c.id)) { suona("si"); app.cambiato(); } } }, ritratto(c.dna, 32), c.nome)),
          bottone(T.annulla, chiudi, { tipo: "piccolo" }));
      };
      if (o.stato === "tenuta") chiudi();
      return h("li", { style: "display:grid;gap:8px" }, h("div", { class: "fila" }, el, h("div", { class: "cresce" }, h("b", null, o.nome),
        h("div", { class: "tenue" }, `${NOME_ABILITA[o.abilita]}, ${riempi(T.giorno, { n: o.giorno }).toLowerCase()}${o.stato === "tenuta" ? "" : `, ${T.scheda[o.stato]}`}`))), azioni);
    })));
}

function guardaroba(app: App, s: Stato): HTMLElement {
  return h("section", { class: "scheda" }, h("h3", null, T.scheda.guardaroba),
    s.guardaroba.length ? h("ul", { class: "elenco" }, s.guardaroba.map((id) => {
      const su = s.indossa.includes(id);
      return h("li", { class: "fila" }, ritratto(s.io.dna, 60, { fase: faseCrescita(s.giorno), indossa: [id] }), h("b", { class: "cresce" }, vestito(id)?.nome),
        bottone(su ? T.scheda.togli : T.scheda.indossa, () => { indossa(app.stato, id); app.cambiato(); }, { tipo: "piccolo", spento: app.inGiro, id: `metti-${id}` }));
    })) : h("p", { class: "tenue" }, T.scheda.guardarobaVuoto));
}

function reputazione(_: App, s: Stato): HTMLElement {
  return h("section", { class: "scheda" }, h("h3", null, T.scheda.reputazione),
    h("div", { class: "cambio" }, h("span", null, T.scheda.fama[Math.min(4, Math.floor(s.reputazione / 20))]), h("span", { class: "valore" }, String(Math.round(s.reputazione)))),
    h("div", { class: "metro", role: "meter", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(s.reputazione), "aria-label": T.scheda.reputazione }, h("i", { style: `width:${s.reputazione}%` })));
}

extraScheda.push((_app, s) => h("section", { class: "scheda" },
  h("div", { class: "fila" }, h("h3", { class: "cresce" }, T.scheda.storie), h("span", { class: "tenue" }, riempi(T.scheda.storieConta, { n: s.finali.length, max: N_FINALI }))),
  s.finali.length > 0 && h("p", { class: "tenue" }, T.scheda.storieCome),
  s.finali.length ? h("ul", { class: "elenco" }, TRAME.filter((t) => s.finali.some((f) => f.startsWith(`${t.id}-`))).map((t) => h("li", null, h("b", null, t.titolo),
    t.finali.map((f, i) => (s.finali.includes(`${t.id}-${i}`) ? h("p", null, f.titolo) : h("p", { class: "tenue" }, T.scheda.daScoprire)))))) : h("p", { class: "tenue" }, T.scheda.storieVuoto)));
extraScheda.push(reputazione, opere, guardaroba);
