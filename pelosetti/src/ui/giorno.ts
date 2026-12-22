import { T } from "../data/interfaccia";
import { AGGETTIVI, ART_CASA, FACILE, POLI, A_LUOGO, NOME_ABILITA, NOME_FASE, NOME_UMORE, PENSIERI } from "../data/testi";
import { ABILITA_DI } from "../sim/abilita";
import { prossimaCasa } from "../sim/economia";
import { specialeDel, specialeOggi } from "../sim/speciali";
import { capitoloOggi, defTrama, leggiConta, N_FINALI, probabilitaTrama } from "../sim/trame";
import { postiCasa } from "../sim/case";
import { faseCrescita } from "../sim/giornata";
import { hash } from "../sim/rng";
import { riempi } from "../sim/testo";
import type { Asse, Cambiamento, Stato } from "../sim/tipi";
import type { App } from "./app";
import { bottone, h, icona, numero, segno } from "./dom";
import { ritratto } from "./tele";
import { suona } from "./suoni";
import { lettore } from "./video";

const maiuscola = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const faccia = (s: Stato, lato: number, e = s.umore.tipo) => ritratto(s.io.dna, lato, { espressione: e, fase: faseCrescita(s.giorno), indossa: s.indossa });

export function metroEnergia(v: number): HTMLElement {
  return h("div", { class: "fila" }, h("span", null, T.mattina.energia),
    h("div", { class: "metro cresce", role: "meter", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(v), "aria-label": T.mattina.energia }, h("i", { style: `width:${v}%` })),
    h("span", { class: "valore" }, String(Math.round(v))));
}

/** Cosa serve per riuscire e quanto è probabile, a parole. */
function requisito(s: Stato, conta: Parameters<typeof leggiConta>[0]): HTMLElement {
  const c = leggiConta(conta), p = probabilitaTrama(s.io, conta);
  const cosa = "abilita" in c ? NOME_ABILITA[c.abilita] : POLI[c.asse][c.alto ? 1 : 0].toLowerCase();
  return h("span", { class: "dove" }, h("span", null, riempi(T.mattina.conta, { cosa })), h("span", null, FACILE[p < 45 ? 0 : p < 65 ? 1 : 2]));
}

function cartaSpeciale(s: Stato): HTMLElement | null {
  const sp = specialeOggi(s);
  return sp && h("div", { class: "scheda speciale" }, h("span", { class: "occhiello" }, T.mattina.oggi), h("h3", null, sp.nome), h("p", null, sp.annuncio), h("p", null, h("b", null, sp.regola)));
}

/** Il bivio della storia: si sceglie prima dell'obiettivo. */
function pannelloBivio(app: App): HTMLElement {
  const s = app.stato, { def, cap, altro } = capitoloOggi(s)!;
  const v = { nome: s.io.nome, altro: altro.nome };
  return h("div", { style: "display:grid;gap:14px" },
    cartaSpeciale(s),
    h("div", { class: "fila" }, faccia(s, 84), ritratto(altro.dna, 60, { specchio: true }),
      h("div", { class: "cresce" }, h("span", { class: "occhiello" }, `${riempi(T.mattina.storia, { n: s.trama!.parte + 1 })} · ${def.titolo}`), h("h2", null, cap.titolo))),
    h("p", { class: "racconto" }, riempi(cap.testo, v)),
    h("h3", null, T.mattina.bivio),
    h("div", { class: "scelte" }, cap.scelte.map((c, i) =>
      h("button", { type: "button", class: "scelta", "data-id": `bivio-${i}`, onclick: () => { suona("tocco"); app.bivio(i); } }, h("span", { class: "t" }, riempi(c.testo, v)), requisito(s, c.conta)))));
}

export function pannelloMattina(app: App): HTMLElement {
  const cap = capitoloOggi(app.stato);
  if (cap && app.stato.trama!.scelta === null) return pannelloBivio(app);
  const s = app.stato;
  const frasi = PENSIERI[s.umore.tipo];
  const fase = faseCrescita(s.giorno);
  const cresciuto = s.giorno > 1 && fase > faseCrescita(s.giorno - 1);
  return h("div", { class: "contenuto", style: "display:grid;gap:14px" },
    h("div", { class: "fila" }, faccia(s, 84),
      h("div", { class: "cresce fumo" }, h("h2", null, riempi(T.mattina.titolo, { nome: s.io.nome })), h("p", null, `«${frasi[hash(s.seme, s.giorno) % frasi.length]}»`))),
    cresciuto && h("p", { class: "suggerimento" }, riempi(T.mattina.cresciuto, { fase: NOME_FASE[fase] })),
    h("div", { style: "display:grid;gap:4px" },
      h("p", null, h("b", null, riempi(T.mattina.umore, { umore: NOME_UMORE[s.umore.tipo] })), h("span", { class: "tenue" }, ` · ${s.umore.perche}`)),
      metroEnergia(s.energia)),
    cap ? h("p", { class: "promessa" }, riempi(T.mattina.scelto, { luogo: A_LUOGO[cap.cap.luogo], scelta: riempi(cap.cap.scelte[s.trama!.scelta!]!.testo, { nome: s.io.nome, altro: cap.altro.nome }) })) : cartaSpeciale(s),
    app.suggerimento(0), s.monete >= 60 && s.casa.livello === 0 && app.suggerimento(4),
    h("h3", null, T.mattina.scegli),
    h("div", { class: "scelte" }, s.obiettivi.map((o, i) => {
      const ab = ABILITA_DI[o.luogo];
      return h("button", { type: "button", class: "scelta", "data-id": `obiettivo-${i}`, onclick: () => { suona("si"); app.obiettivo(i); } },
        h("span", { class: "t" }, o.testo), h("span", { class: "tenue" }, o.motivo),
        h("span", { class: "dove" }, h("span", null, maiuscola(A_LUOGO[o.luogo]) + (ab ? ` · ${NOME_ABILITA[ab]}` : "")), h("span", null, riempi(T.mattina.premio, { n: o.premio + 1 }))));
    }),
      h("button", { type: "button", class: "scelta guida", "data-id": "libera", onclick: () => { suona("si"); app.libera(); } }, h("span", { class: "t" }, T.libera.titolo), h("span", { class: "tenue" }, T.libera.sotto))));
}

export function pannelloMomento(app: App): HTMLElement {
  const s = app.stato, g = s.giornata!, m = g.momento!;
  const e = g.eventi.find((x) => x.id === m.eventoId)!;
  const altro = e.altri[0] ? s.compagni.find((c) => c.id === e.altri[0]) : undefined;
  return h("div", { style: "display:grid;gap:14px" },
    h("div", { class: "fila" }, faccia(app.noto, 84, e.espressione), altro && ritratto(altro.dna, 60, { espressione: e.tipo === "litigio" ? "arrabbiato" : "felice", specchio: true }),
      h("p", { class: "cresce fumo" }, e.testo)),
    h("h2", null, m.domanda),
    app.suggerimento(2),
    h("div", { class: "scelte" }, m.risposte.map((r, i) =>
      h("button", { type: "button", class: "scelta", "data-id": `risposta-${i}`, onclick: () => { suona("tocco"); app.risposta(i); } }, h("span", { class: "t" }, r.testo)))));
}

export function pannelloEsito(app: App): HTMLElement {
  const s = app.stato, g = s.giornata!, m = g.momento!;
  const r = m.risposte[m.scelta!]!;
  const perche = g.cambiamenti.filter((c) => c.slot === g.tappaMomento && c.perche.includes(`«${r.testo}»`));
  return h("div", { style: "display:grid;gap:14px" },
    h("p", { class: "tenue" }, T.momento.dopo),
    h("div", { class: "fila" }, faccia(app.noto, 84, r.umore >= 0 ? "felice" : "imbarazzato"), h("h3", { class: "cresce fumo" }, m.esito)),
    h("ul", { class: "elenco fitto scheda" }, perche.map((c) => rigaCambio(s, c, false))),
    bottone(T.avanti, () => app.riprendi(), { tipo: "forte largo", id: "continua" }));
}

/** "Più gentile", "Studio: livello 3", "Bruscolo +9"… */
export function nomeCambio(s: Stato, c: Cambiamento): string {
  switch (c.tipo) {
    case "carattere": return maiuscola(riempi(T.sera.piu, { agg: AGGETTIVI[c.chi as Asse][c.a > c.da ? 1 : 0] }));
    case "abilita": return riempi(T.sera.livello, { abilita: NOME_ABILITA[c.chi as keyof typeof NOME_ABILITA], n: c.a });
    case "relazione": return s.compagni.find((x) => x.id === c.chi)?.nome ?? T.amici.visitatore;
    case "monete": return T.sera.monete;
    case "reputazione": return T.sera.reputazione;
    case "opera": return `«${c.perche}»`;
    default: return T.sera.casa;
  }
}
function rigaCambio(s: Stato, c: Cambiamento, spiega = true): HTMLElement {
  const d = Math.round((c.a - c.da) * 10) / 10;
  return h("li", { class: "cambio" },
    h("div", null, nomeCambio(s, c), spiega && c.tipo !== "opera" && h("span", { class: "tenue" }, c.perche)),
    c.tipo === "opera" || c.tipo === "casa" || c.tipo === "abilita" ? icona("stella") : h("span", { class: `valore ${d > 0 ? "su" : "giu"}` }, c.tipo === "carattere" ? `${numero(c.da)} → ${numero(c.a)}` : segno(d)));
}

/** Unisce i cambiamenti con lo stesso soggetto e lo stesso motivo. */
function riassumi(l: Cambiamento[]): Cambiamento[] {
  const out: Cambiamento[] = [];
  for (const c of l) {
    const u = out.find((x) => x.tipo === c.tipo && x.chi === c.chi && (c.tipo === "carattere" || c.tipo === "abilita" || x.perche === c.perche));
    if (!u) out.push({ ...c });
    else if (c.tipo === "carattere" || c.tipo === "abilita") {
      u.a = c.a;
      if (!u.perche.includes(c.perche)) u.perche += `. ${c.perche}`;
    } else u.a += c.a - c.da;
  }
  return out.filter((c) => c.a !== c.da);
}

/** Com'è andata la puntata di oggi e, se è l'ultima, il finale. */
function cartaStoria(s: Stato): HTMLElement | null {
  const st = s.giornata!.storia;
  if (!st) return null;
  const def = defTrama(st.id), altro = s.compagni.find((c) => c.id === st.altro);
  const v = { nome: s.io.nome, altro: altro?.nome ?? T.amici.visitatore };
  const f = st.finale === undefined ? null : def.finali[st.finale]!;
  return h("section", { class: `scheda ${f ? "speciale" : ""}` },
    h("span", { class: "occhiello" }, riempi(T.sera.storia, { storia: def.titolo, n: st.parte + 1 })),
    h("p", null, st.testo),
    f && [h("h3", null, riempi(T.sera.finale, { titolo: f.titolo })), h("p", null, riempi(f.testo, v)),
      h("p", null, h("b", null, st.nuovo ? riempi(T.sera.finaleNuovo, { n: s.finali.length, max: N_FINALI }) : T.sera.finaleVisto)), h("p", null, riempi(T.sera.soprannome, { s: f.soprannome }))]);
}

/** Qualcuno suona: si decide se farlo entrare. */
function cartaPorta(app: App, s: Stato): HTMLElement | null {
  const c = s.compagni.find((x) => x.id === s.casa.suona);
  if (!c) return s.casa.ospiti.length ? h("p", { class: "promessa" }, riempi(T.porta.ospiti, { n: s.casa.ospiti.length + 1, max: postiCasa(s.casa.livello) })) : null;
  return h("section", { class: "scheda speciale" }, h("div", { class: "fila" }, ritratto(c.dna, 68), h("div", { class: "cresce" }, h("h3", null, T.porta.suonano), h("p", null, riempi(T.porta.chi, { nome: c.nome })))),
    h("div", { class: "gettoni" }, bottone(T.porta.si, () => { suona("si"); app.apriPorta(true); }, { tipo: "piccolo verde", id: "porta-si" }), bottone(T.porta.no, () => app.apriPorta(false), { tipo: "piccolo", id: "porta-no" })));
}

/** Un motivo per tornare: cosa aspetta domani. Dice solo cose vere. */
function cartaDomani(s: Stato): HTMLElement | null {
  const sp = specialeDel(s.seme, s.giorno + 1), t = s.trama;
  const def = t && t.parte <= 2 ? defTrama(t.id) : null, cap = def?.capitoli[t!.parte];
  const righe = [sp?.vigilia, cap && !sp?.chiusi?.includes(cap.luogo) && riempi(T.sera.continua, { titolo: cap.titolo })].filter((x) => !!x);
  if (!righe.length) {
    const poi = specialeDel(s.seme, s.giorno + 2);
    return poi && h("section", { class: "scheda domani" }, h("p", null, h("b", null, riempi(T.sera.dopodomani, { nome: poi.nome }))));
  }
  return h("section", { class: "scheda domani" }, h("span", { class: "occhiello" }, T.sera.domani), righe.map((x) => h("p", null, h("b", null, x as string))));
}

export function pannelloSera(app: App): HTMLElement {
  const s = app.stato, g = s.giornata!;
  const tutti = riassumi(g.cambiamenti);
  const gruppo = (titolo: string, tipi: Cambiamento["tipo"][], totale = false) => {
    const l = tutti.filter((c) => tipi.includes(c.tipo));
    if (!l.length) return null;
    const t = Math.round(l.reduce((a, c) => a + c.a - c.da, 0) * 10) / 10;
    return h("section", { class: "scheda" },
      h("div", { class: "fila" }, h("h3", { class: "cresce" }, titolo), totale && h("span", { class: `valore ${t >= 0 ? "su" : "giu"}` }, segno(t))),
      h("ul", { class: "elenco fitto" }, l.map((c) => (totale ? h("li", { class: "cambio" }, h("div", null, c.perche), h("span", { class: `valore ${c.a > c.da ? "su" : "giu"}` }, segno(Math.round((c.a - c.da) * 10) / 10))) : rigaCambio(s, c)))));
  };
  const casa = prossimaCasa(s);
  return h("div", { style: "display:grid;gap:14px" },
    h("div", { class: "fila" }, faccia(s, 72),
      h("div", { class: "cresce" }, h("h2", null, riempi(T.sera.titolo, { n: s.giorno })),
        h("p", null, h("b", { class: g.riuscito ? "su" : "" }, g.libera ? g.obiettivo.testo : g.riuscito ? T.sera.riuscito : T.sera.fallito), !g.libera && [h("br"), h("span", { class: "tenue" }, g.obiettivo.testo)]))),
    app.suggerimento(3),
    cartaPorta(app, s),
    cartaStoria(s),
    h("h3", null, T.sera.video), lettore(app, s.ricordi[0]!),
    casa && !casa.manca && h("div", { class: "suggerimento" }, h("p", null, riempi(T.sera.casaPronta, { casa: ART_CASA[casa.livello] })), bottone(T.sera.vaiCasa, () => app.vai("casa"), { tipo: "piccolo" })),
    h("h3", null, T.sera.cambiamenti),
    gruppo(T.sera.carattere, ["carattere"]), gruppo(T.sera.abilita, ["abilita", "opera"]), gruppo(T.sera.amicizie, ["relazione"]),
    gruppo(T.sera.monete, ["monete"], true), gruppo(T.sera.reputazione, ["reputazione"], true), gruppo(T.sera.casa, ["casa"]),
    h("p", { class: "tenue" }, `${riempi(T.mattina.umore, { umore: NOME_UMORE[s.umore.tipo] })}. ${s.umore.perche}`),
    cartaDomani(s),
    bottone(riempi(T.sera.buonanotte, { nome: s.io.nome }), () => { suona("sera"); app.domani(); }, { tipo: "forte largo", icona: "luna", id: "domani" }));
}
