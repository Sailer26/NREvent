import { T } from "../data/interfaccia";
import { A_LUOGO, INFO_LUOGO, INFO_TRATTO, NOME_ABILITA, NOME_FASE, NOME_LUOGO, NOME_STATO, NOME_TRATTO, POLI } from "../data/testi";
import { abitudini, faseCrescita } from "../sim/giornata";
import { servono } from "../sim/abilita";
import { descrivi } from "../sim/carattere";
import { statoRelazione } from "../sim/relazioni";
import { riempi } from "../sim/testo";
import { ABILITA, ASSI, type LuogoId, type Pelosetto, type Stato } from "../sim/tipi";
import type { App } from "./app";
import { bottoneIcona, h, numero } from "./dom";
import { ritratto, vivo } from "./tele";
import { nomeCambio } from "./giorno";

const maiuscola = (s: string) => s[0]!.toUpperCase() + s.slice(1);

export function testata(app: App, titolo: string, prima?: Node): HTMLElement {
  return h("div", { class: "testata" }, prima, h("h2", null, titolo), bottoneIcona(T.chiudi, "x", () => app.vai("citta"), "", "chiudi"));
}

export function assi(p: Pelosetto): HTMLElement {
  return h("div", { style: "display:grid;gap:12px" }, ASSI.map((a) => {
    const v = p.carattere[a], [basso, alto] = POLI[a];
    return h("div", { class: "asse" },
      h("div", { class: "poli" }, h(v < 50 ? "b" : "span", null, basso), h("span", { class: "valore" }, numero(Math.round(v))), h(v >= 50 ? "b" : "span", null, alto)),
      h("div", { class: "metro centro", role: "meter", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(v), "aria-label": `${basso} – ${alto}` },
        h("i", { style: `left:${Math.min(50, v)}%;width:${Math.abs(v - 50)}%` })));
  }));
}

export function pannelloPelosetto(app: App): HTMLElement {
  const s = app.noto, io = s.io;
  const fase = faseCrescita(s.giorno);
  return h("div", { style: "display:grid;gap:14px" },
    testata(app, io.nome),
    h("div", { class: "scheda", style: "justify-items:center;text-align:center;background:#ffd98a" },
      vivo(io.dna, 240, 200, { fase, espressione: s.umore.tipo, indossa: s.indossa }),
      h("p", null, h("b", null, descrivi(io.carattere, io.tratti))), h("p", { class: "tenue" }, maiuscola(riempi(T.scheda.fase, { fase: NOME_FASE[fase], n: s.giorno })))),
    app.inGiro && h("p", { class: "suggerimento" }, T.scheda.inGiro),
    h("section", { class: "scheda" }, h("h3", null, T.scheda.carattere), assi(io)),
    h("section", { class: "scheda" }, h("h3", null, T.scheda.perche),
      s.storia.length ? h("ul", { class: "elenco fitto" }, s.storia.slice(0, 6).map((c) => h("li", { class: "cambio" },
        h("div", null, nomeCambio(s, c), h("span", { class: "tenue" }, `${riempi(T.giorno, { n: c.giorno })}. ${c.perche}`)), h("span", { class: "valore" }, `${numero(c.da)} → ${numero(c.a)}`))))
        : h("p", { class: "tenue" }, T.scheda.percheVuoto)),
    h("section", { class: "scheda" }, h("h3", null, T.scheda.tratti), io.tratti.map((t) => h("p", null, h("b", null, `${maiuscola(NOME_TRATTO[t])}. `), INFO_TRATTO[t]))),
    h("section", { class: "scheda" }, h("h3", null, T.scheda.abilita), h("ul", { class: "elenco" }, ABILITA.map((a) => {
      const st = io.abilita[a];
      const nota = io.talenti.includes(a) ? T.scheda.talento : io.difficili.includes(a) ? T.scheda.difficile : "";
      return h("li", null,
        h("div", { class: "cambio" }, h("div", null, h("b", null, NOME_ABILITA[a]), nota && h("span", { class: "tenue", style: "display:inline" }, ` · ${nota}`)), h("span", { class: "valore" }, riempi(T.scheda.livello, { n: st.livello }))),
        h("div", { class: "metro", "aria-hidden": "true" }, h("i", { style: `width:${st.livello >= 10 ? 100 : (st.exp / servono(st.livello)) * 100}%` })),
        io.difficili.includes(a) && st.livello === 5 && !st.insegnata && h("p", { class: "tenue" }, T.scheda.maestro));
    }))),
    extraScheda.map((f) => f(app, s)));
}
/** Sezioni aggiunte dalle fasi successive: opere, guardaroba, reputazione. */
export const extraScheda: ((app: App, s: Stato) => HTMLElement | null)[] = [];

export function pannelloLuogo(app: App, id: string): HTMLElement {
  const l = id as LuogoId;
  const fig = app.orario.tutti(app.tempo);
  const tappa = app.orario.fineTappa.filter((t) => app.tempo >= t).length;
  const g = app.stato.giornata;
  const qui = g && app.inGiro ? app.stato.compagni.filter((c) => g.programma[c.id]?.[Math.min(tappa, 3)] === l && fig.find((f) => f.id === c.id)?.passo === null) : [];
  return h("div", { style: "display:grid;gap:12px" },
    testata(app, NOME_LUOGO[l]), h("p", null, INFO_LUOGO[l]),
    h("p", { class: "tenue" }, qui.length ? T.luogo.adesso : T.luogo.nessuno),
    qui.length > 0 && h("div", { class: "gettoni" }, qui.map((c) => h("button", { type: "button", class: "btn piccolo", onclick: () => app.apriExtra({ tipo: "compagno", id: c.id }) }, ritratto(c.dna, 32), c.nome))));
}

export function pannelloCompagno(app: App, id: string): HTMLElement {
  if (id === "io") return pannelloPelosetto(app);
  const s = app.noto;
  const c = s.compagni.find((x) => x.id === id);
  if (!c) return testata(app, T.amici.titolo);
  const r = s.relazioni[id]!;
  const st = statoRelazione(r);
  const [a, b] = abitudini(c);
  return h("div", { style: "display:grid;gap:12px" },
    testata(app, st === "ignoto" ? T.amici.ignoto : c.nome, ritratto(c.dna, 64, { espressione: st === "nemico" || st === "antipatico" ? "arrabbiato" : st === "ignoto" ? "neutro" : "felice" })),
    st === "ignoto" ? h("p", null, riempi(T.amici.ignotoInfo, { a: A_LUOGO[a] })) : [
      h("p", null, h("b", null, `${NOME_STATO[st]}. `), `${descrivi(c.carattere, c.tratti)}.`),
      h("p", { class: "tenue" }, riempi(T.amici.abitudini, { a: A_LUOGO[a], b: A_LUOGO[b] })),
      r.episodi[0] && h("p", { class: "tenue" }, `${riempi(T.amici.giornoN, { n: r.episodi[0].giorno })}: ${r.episodi[0].testo}`),
    ]);
}
