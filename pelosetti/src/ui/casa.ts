import { ALTEZZA, disegnaArredi, disegnaMobile, disegnaStanza, MURO } from "../city/stanza";
import { daIso, iso } from "../city/mappa";
import { T } from "../data/interfaccia";
import { ART_CASA, INFO_CASA, NOME_CASA } from "../data/testi";
import { CASE, MOBILI, VESTITI } from "../data/negozio";
import { disegnaPelosetto } from "../pet/disegno";
import { fattorePrezzo, mobile, prezzo, prossimaCasa } from "../sim/economia";
import { faseCrescita } from "../sim/giornata";
import { compraMobile, compraVestito, costruisciCasa, posaMobile, postoLibero, primoPosto, riponiMobile, spostaMobile } from "../sim/partita";
import { riempi } from "../sim/testo";
import type { Stato } from "../sim/tipi";
import type { App } from "./app";
import { bottone, bottoneIcona, h, icona, riduciMoto } from "./dom";
import { testata } from "./scheda";
import { suona } from "./suoni";
import { anima, ritratto, tela } from "./tele";

/** Scelte dell'interfaccia: non fanno parte della partita. */
let linguetta: "interno" | "negozio" = "interno";
let scelto: { uid: number } | { tipo: string } | null = null;
const lui = { x: 0.5, y: 0.5, da: [0.5, 0.5], a: [0.5, 0.5], t0: 0, cambio: 0 };

export function pannelloCasa(app: App): HTMLElement {
  const s = app.stato, chiuso = app.inGiro;
  const livello = app.noto.casa.livello;
  const p = prossimaCasa(app.noto);
  const meta = p ? CASE[p.livello]! : null;
  return h("div", { style: "display:grid;gap:14px" }, testata(app, NOME_CASA[livello]!),
    chiuso && h("p", { class: "suggerimento" }, T.scheda.inGiro),
    h("div", { class: "spunta", role: "group", "aria-label": T.nav.casa }, (["interno", "negozio"] as const).map((l) =>
      h("button", { type: "button", "aria-pressed": linguetta === l, "data-id": `casa-${l}`, onclick: () => { linguetta = l; scelto = null; app.disegna(true); } }, T.casa[l]))),
    linguetta === "interno"
      ? [h("p", { class: "tenue" }, INFO_CASA[livello]), stanza(app, app.noto, chiuso), !chiuso && attrezzi(app, s),
        p && meta ? h("section", { class: "scheda" }, h("h3", null, riempi(T.casa.prossima, { casa: NOME_CASA[p.livello]! })),
          h("p", { class: "tenue" }, riempi(T.casa.servono, { n: p.monete, l: p.costruzione })),
          h("div", { class: "metro", "aria-hidden": "true" }, h("i", { style: `width:${Math.min(100, (app.noto.monete / p.monete) * 100)}%` })),
          p.manca && h("p", null, p.manca === "monete" ? riempi(T.casa.mancaMonete, { n: p.monete - app.noto.monete }) : riempi(T.casa.mancaCostruzione, { l: p.costruzione, o: app.noto.io.abilita.costruzione.livello })),
          bottone(T.casa.costruisci, () => {
            if (!costruisciCasa(s)) return;
            app.tutorial(4);
            suona("costruisci");
            app.cambiato();
            app.avviso(riempi(T.casa.costruita, { casa: ART_CASA[s.casa.livello]! }));
          }, { tipo: "forte largo", spento: chiuso || !!p.manca, id: "costruisci" }))
          : h("p", { class: "scheda" }, T.casa.ultima)]
      : negozio(app, app.noto, chiuso));
}

function stanza(app: App, s: Stato, chiuso: boolean): HTMLElement {
  const L = CASE[s.casa.livello]!.lato;
  const w = Math.min(380, Math.max(300, (app.largo ? 380 : innerWidth - 32)));
  const k = w / (L * 64 + 26);
  const a = Math.round((L * 32 + MURO + 26) * k);
  const ox = w / 2 / k, oy = MURO + 8;
  // Il fondale è fermo: si disegna una volta sola.
  const fondo = tela(w, a);
  fondo.ctx.scale(k, k);
  fondo.ctx.translate(ox, oy);
  disegnaStanza(fondo.ctx, s.casa.livello);
  const libera = (x: number, y: number) => x >= 0 && y >= 0 && x < L && y < L && !s.casa.arredi.some((r) => {
    const m = mobile(r.tipo)!;
    return !m.piatto && x >= r.x && x < r.x + m.w && y >= r.y && y < r.y + m.d;
  });
  const caselle: [number, number][] = [];
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (libera(x, y)) caselle.push([x + 0.5, y + 0.5]);
  if (!libera(Math.floor(lui.a[0]!), Math.floor(lui.a[1]!))) {
    const c = [...caselle].sort((p, q) => Math.hypot(p[0] - L / 2, p[1] - L / 2) - Math.hypot(q[0] - L / 2, q[1] - L / 2))[0];
    if (c) Object.assign(lui, { a: c, da: c, t0: -9 });
  }
  const fase = faseCrescita(s.giorno);
  const cv = anima(w, a, (c, t) => {
    c.drawImage(fondo.el, 0, 0, w, a);
    c.scale(k, k);
    c.translate(ox, oy);
    if (scelto && !chiuso) {
      c.strokeStyle = "rgba(59,31,51,.22)";
      c.lineWidth = 1.2;
      c.beginPath();
      for (let i = 0; i <= L; i++) { c.moveTo(...iso(i, 0)); c.lineTo(...iso(i, L)); c.moveTo(...iso(0, i)); c.lineTo(...iso(L, i)); }
      c.stroke();
    }
    // Passeggia tra le caselle libere vicine.
    if (t > lui.cambio && !riduciMoto() && !chiuso) {
      const v = caselle.filter(([x, y]) => Math.abs(x - lui.a[0]!) + Math.abs(y - lui.a[1]!) === 1);
      lui.da = lui.a;
      lui.a = v.length ? v[Math.floor(Math.random() * v.length)]! : lui.a;
      lui.t0 = t;
      lui.cambio = t + 2.2 + Math.random() * 2.5;
    }
    const q = Math.min(1, Math.max(0, (t - lui.t0) / 0.9)), mosso = q < 1 && lui.da !== lui.a;
    const x = lui.da[0]! + (lui.a[0]! - lui.da[0]!) * q, y = lui.da[1]! + (lui.a[1]! - lui.da[1]!) * q;
    const dx = lui.a[0]! - lui.da[0]!, dy = lui.a[1]! - lui.da[1]!;
    disegnaArredi(c, s.casa.arredi, t, chiuso || !caselle.length ? [] : [{ x, y, disegna: (d) => {
      d.scale(0.5, 0.5);
      disegnaPelosetto(d, s.io.dna, { fase, espressione: s.umore.tipo, indossa: s.indossa, ombra: true, specchio: dx - dy < 0, spalle: mosso && dx + dy < 0, posa: { t, passo: mosso ? q * 2 : undefined, palpebre: t % 3.9 > 3.7 ? 1 : 0 } });
    } }], (r) => {
      if (!scelto || !("uid" in scelto) || scelto.uid !== r.uid) return;
      const m = mobile(r.tipo)!;
      c.beginPath();
      [[0, 0], [m.w, 0], [m.w, m.d], [0, m.d]].forEach(([u, v], i) => c[i ? "lineTo" : "moveTo"](...iso(r.x + u!, r.y + v!)));
      c.closePath();
      c.fillStyle = "rgba(255,197,61,.75)";
      c.fill();
      c.strokeStyle = "#a83413";
      c.lineWidth = 2.5;
      c.stroke();
    });
  }, "stanza");
  lui.cambio = Math.min(lui.cambio, 2);
  lui.t0 = -9;
  cv.setAttribute("role", "img");
  cv.setAttribute("aria-label", T.casa.interno);
  cv.dataset.id = "stanza";
  cv.addEventListener("click", (e) => {
    if (chiuso) return;
    const r = cv.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * w / k - ox, py = ((e.clientY - r.top) / r.height) * a / k - oy;
    const [gx, gy] = daIso(px, py).map(Math.floor) as [number, number];
    // Si tocca il volume dell'oggetto, non solo la base.
    const colpito = [...s.casa.arredi].sort((p, q) => zeta(q) - zeta(p)).find((o) => {
      const m = mobile(o.tipo)!;
      for (let z = 0; z <= (ALTEZZA[o.tipo] ?? 0); z += 6) {
        const [u, v] = daIso(px, py + z);
        if (u >= o.x && u < o.x + m.w && v >= o.y && v < o.y + m.d) return true;
      }
      return false;
    });
    if (scelto) {
      const sc = scelto;
      if ("uid" in sc && colpito?.uid === sc.uid) scelto = null;
      else if ("uid" in sc ? spostaMobile(s, sc.uid, gx, gy) : posaMobile(s, sc.tipo, gx, gy)) {
        suona("posa");
        scelto = null;
      } else if (colpito) scelto = { uid: colpito.uid };
      else if (gx < 0 || gy < 0 || gx >= L || gy >= L) scelto = null;
      else return app.avviso(T.casa.nonEntra);
    } else if (colpito) {
      scelto = { uid: colpito.uid };
      suona("tocco");
    } else return;
    app.cambiato();
  });
  return h("div", { style: "display:grid;justify-items:center;background:#ffd98a;border-radius:18px;padding:6px 0;overflow:hidden" }, cv);
}
const zeta = (a: { tipo: string; x: number; y: number }) => {
  const m = mobile(a.tipo)!;
  return (m.piatto ? -100 : 0) + a.x + a.y + (m.w + m.d) / 2;
};

function attrezzi(app: App, s: Stato): HTMLElement {
  const casa = s.casa;
  const sel = scelto && "uid" in scelto ? casa.arredi.find((a) => a.uid === (scelto as { uid: number }).uid) : null;
  const daPosare = scelto && "tipo" in scelto ? scelto.tipo : null;
  const muovi = (dx: number, dy: number) => () => {
    if (!sel) return;
    if (spostaMobile(s, sel.uid, sel.x + dx, sel.y + dy)) { suona("posa"); app.cambiato(); } else app.avviso(T.casa.nonEntra);
  };
  const freccia = (nome: string, gradi: number, f: () => void, id: string) => {
    const b = bottoneIcona(nome, "direzione", f, "", id);
    b.querySelector("svg")!.style.transform = `rotate(${gradi}deg)`;
    return b;
  };
  return h("div", { style: "display:grid;gap:10px" },
    sel ? h("section", { class: "scheda" },
      h("p", null, riempi(T.casa.selezionato, { nome: mobile(sel.tipo)!.nome })),
      h("div", { class: "gettoni" },
        freccia(T.casa.sposta.sinistra, 210, muovi(-1, 0), "m-sinistra"), freccia(T.casa.sposta.su, -30, muovi(0, -1), "m-su"),
        freccia(T.casa.sposta.giu, 150, muovi(0, 1), "m-giu"), freccia(T.casa.sposta.destra, 30, muovi(1, 0), "m-destra")),
      h("div", { class: "gettoni" },
        bottone(T.casa.riponi, () => { riponiMobile(s, sel.uid); scelto = null; app.cambiato(); }, { tipo: "piccolo", id: "riponi" }),
        bottone(T.casa.lascia, () => { scelto = null; app.disegna(true); }, { tipo: "piccolo verde", id: "fatto" })))
      : h("p", { class: "tenue" }, casa.arredi.length || casa.magazzino.length ? T.casa.sistema : T.casa.vuoto),
    casa.arredi.length > 0 && !sel && h("div", { class: "gettoni" }, casa.arredi.map((a) => h("button", { type: "button", class: "btn piccolo", "data-id": `arredo-${a.uid}`, onclick: () => { scelto = { uid: a.uid }; app.disegna(true); } }, mobile(a.tipo)!.nome))),
    casa.magazzino.length > 0 && h("section", { class: "scheda" }, h("h3", null, T.casa.magazzino), h("div", { class: "gettoni" },
      casa.magazzino.map((tipo, i) => h("button", {
        type: "button", class: `btn piccolo ${daPosare === tipo ? "verde" : ""}`, "data-id": `magazzino-${i}`, "aria-pressed": daPosare === tipo,
        onclick: () => {
          // Secondo tocco: lo sistema da solo nel primo posto libero.
          if (daPosare === tipo) {
            const q = primoPosto(s, tipo);
            if (!q) return app.avviso(T.casa.nessunPosto);
            posaMobile(s, tipo, q.x, q.y);
            scelto = null;
            suona("posa");
            return app.cambiato();
          }
          scelto = { tipo };
          app.disegna(true);
        },
      }, daPosare === tipo ? `${T.casa.posa}: ${mobile(tipo)!.nome}` : mobile(tipo)!.nome)))));
}

function negozio(app: App, s: Stato, chiuso: boolean): (HTMLElement | null)[] {
  const f = Math.round((1 - fattorePrezzo(s.reputazione)) * 100);
  const riga = (id: string, nome: string, figura: HTMLElement, base: number, nota: string | null, compra: () => boolean) => {
    const p = prezzo(s, base), manca = p - s.monete;
    return h("li", { class: "fila" }, figura,
      h("div", { class: "cresce" }, h("b", null, nome), h("div", { class: "tenue prezzo" }, nota ?? [icona("moneta"), h("span", null, String(p)), manca > 0 && h("span", null, `· ${riempi(T.casa.mancano, { n: manca })}`)])),
      !nota && bottone(T.casa.compra, () => {
        if (!compra()) return;
        suona("monete");
        app.cambiato();
        app.avviso(riempi(T.casa.comprato, { cosa: nome }));
      }, { tipo: "piccolo", spento: chiuso || manca > 0, id: `compra-${id}` }));
  };
  const fase = faseCrescita(s.giorno);
  return [
    h("p", { class: "tenue" }, f > 0 ? `${riempi(T.casa.sconto, { n: f })} ` : f < 0 ? `${riempi(T.casa.rincaro, { n: -f })} ` : "", T.casa.solo),
    h("section", { class: "scheda" }, h("h3", null, T.casa.vestiti), h("ul", { class: "elenco" }, VESTITI.map((v) =>
      riga(v.id, v.nome, ritratto(s.io.dna, 68, { fase, indossa: [v.id], espressione: "felice", spalle: v.id === "zainetto" }), v.prezzo, s.guardaroba.includes(v.id) ? T.casa.tuo : null, () => compraVestito(app.stato, v.id))))),
    h("section", { class: "scheda" }, h("h3", null, T.casa.mobili), h("ul", { class: "elenco" }, MOBILI.map((m) =>
      riga(m.id, m.nome, figuraMobile(m.id, 68), m.prezzo, m.casa > s.casa.livello ? riempi(T.casa.serveCasa, { casa: ART_CASA[m.casa]! }) : null, () => {
        const st = app.stato;
        if (!compraMobile(st, m.id)) return false;
        const q = primoPosto(st, m.id);
        // Lasciamo libera almeno una casella per lui.
        if (q && postoLibero(st, m.id, q.x, q.y)) posaMobile(st, m.id, q.x, q.y);
        return true;
      })))),
  ];
}

export function figuraMobile(tipo: string, lato: number): HTMLCanvasElement {
  const { el, ctx } = tela(lato, lato, "ritratto");
  const m = mobile(tipo)!, al = ALTEZZA[tipo]!;
  const w = (m.w + m.d) * 32, a = (m.w + m.d) * 16 + al;
  const k = Math.min(1.15, (lato - 6) / Math.max(w, a));
  ctx.translate(lato / 2, lato / 2);
  ctx.scale(k, k);
  ctx.translate(-((m.w - m.d) * 16), -(a / 2 - al));
  disegnaMobile(ctx, tipo, 0, 0, 0.5);
  el.setAttribute("role", "presentation");
  return el;
}
