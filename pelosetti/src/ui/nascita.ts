import { T } from "../data/interfaccia";
import { NOMI } from "../data/testi";
import { disegnaUovo } from "../pet/uovo";
import { disegnaPelosetto } from "../pet/disegno";
import { generaUova, nuovaPartita, pulisciNome, type Uovo } from "../sim/partita";
import { riempi } from "../sim/testo";
import type { Stato } from "../sim/tipi";
import type { App } from "./app";
import { bottone, h, svuota } from "./dom";
import { anima } from "./tele";
import { suona } from "./suoni";

/** Uova → conferma → tre tocchi → nascita → nome. */
export function mostraNascita(app: App, fatto: (s: Stato) => void) {
  const forzato = new URLSearchParams(location.search).get("seme");
  const seme = forzato && /^\d+$/.test(forzato) ? Number(forzato) >>> 0 : crypto.getRandomValues(new Uint32Array(1))[0]!;
  const uova = generaUova(seme);
  const el = h("main", { class: "nascita" });
  const avvisi = [...app.radice.querySelectorAll(".avviso")];
  svuota(app.radice, el, avvisi);

  const scelta = () => {
    svuota(el,
      h("div", { class: "intro" }, h("h1", null, T.uova.titolo), h("p", null, T.uova.sotto)),
      h("div", { class: "uova" }, uova.map((u, i) =>
        h("button", { class: "uovo", type: "button", "data-id": `uovo-${i}`, "aria-label": riempi(T.uova.uovo, { n: i + 1, indizio: u.indole.indizio }), onclick: () => { suona("tocco"); conferma(i); } },
          anima(104, 124, (ctx, t) => { ctx.translate(52, 116); disegnaUovo(ctx, u, t + i * 1.3); }),
          h("span", { class: "t" }, u.indole.indizio)))));
  };

  const conferma = (i: number) => {
    const u = uova[i]!;
    svuota(el, h("div", { class: "centro" },
      anima(220, 240, (ctx, t) => { ctx.translate(110, 220); ctx.scale(1.95, 1.95); disegnaUovo(ctx, u, t); }),
      h("div", { class: "scheda" },
        h("h2", null, T.uova.conferma), h("p", null, `«${u.indole.indizio}»`), h("p", { class: "tenue" }, T.uova.confermaSotto),
        bottone(T.uova.si, () => rompi(i), { tipo: "forte largo", id: "conferma" }),
        bottone(T.uova.no, scelta, { tipo: "largo" }))));
    el.querySelector<HTMLElement>('[data-id="conferma"]')?.focus();
  };

  const rompi = (i: number) => {
    const u = uova[i]!;
    let tocchi = 0, scossa = -9, nato = -1;
    const ora = () => performance.now() / 1000;
    const titolo = h("h2", { "aria-live": "polite" }, T.uova.tocca[0]!);
    // Resta animata anche con "riduci movimento": è la risposta al tocco. In quel caso niente scosse.
    const scena = anima(300, 320, (ctx) => {
      const t = ora();
      ctx.translate(150, 285);
      if (nato < 0) {
        const q = t - scossa;
        if (q < 0.5) ctx.rotate(Math.sin(q * 44) * 0.12 * (1 - q * 2));
        ctx.scale(2.3, 2.3);
        disegnaUovo(ctx, { ...u, movimento: "dondola" }, tocchi ? 0 : t, tocchi);
        return;
      }
      const q = t - nato;
      // Raggi di festa
      ctx.save();
      ctx.translate(0, -95);
      ctx.globalAlpha = Math.max(0, 0.75 - q * 0.12);
      ctx.fillStyle = "#fff1b8";
      for (let k = 0; k < 12; k++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const l = Math.min(170, q * 520);
        ctx.lineTo(-13, -l);
        ctx.lineTo(13, -l);
        ctx.fill();
      }
      ctx.restore();
      const apre = Math.min(1, q * 1.8);
      ctx.save();
      ctx.scale(2.3, 2.3);
      const salto = Math.max(0, Math.sin(Math.min(q * 3.4, Math.PI)) * 24);
      disegnaPelosetto(ctx, u.dna, { fase: 0, ombra: true, espressione: q < 0.6 ? "spaventato" : "felice", posa: { t: q, salto: q < 1 ? salto : Math.max(0, Math.sin(q * 5)) * 3, braccia: q < 1.4 ? [1.5, 1.5] : [0.2, 0.2], palpebre: q % 3.1 > 2.95 ? 1 : 0 } });
      ctx.restore();
      if (apre < 1) for (const s of ["sopra", "sotto"] as const) {
        ctx.save();
        ctx.globalAlpha = 1 - apre * apre;
        ctx.translate(s === "sopra" ? apre * 90 : -apre * 60, s === "sopra" ? -apre * 170 : apre * 24);
        ctx.rotate((s === "sopra" ? 1 : -1) * apre * 0.9);
        ctx.scale(2.3, 2.3);
        disegnaUovo(ctx, u, 0, 0, s);
        ctx.restore();
      }
    }, "", true);
    const sotto = h("div", { class: "scheda" }, titolo, bottone(T.uova.toccaBottone, () => tocca(), { tipo: "forte largo", id: "tocca" }));
    const tocca = () => {
      if (nato >= 0) return;
      tocchi++;
      scossa = ora();
      suona(tocchi < 3 ? "crepa" : "nascita");
      titolo.textContent = T.uova.tocca[tocchi]!;
      if (tocchi >= 3) {
        nato = ora();
        sotto.querySelector("button")?.remove();
        setTimeout(() => nome(i, sotto), 1500);
      }
    };
    svuota(el, h("div", { class: "centro" }, h("button", { type: "button", class: "palco", "data-id": "uovo", "aria-label": T.uova.toccaBottone, onclick: tocca }, scena), sotto));
    el.querySelector<HTMLElement>('[data-id="tocca"]')?.focus();
  };

  const nome = (i: number, dove: HTMLElement) => {
    const u: Uovo = uova[i]!;
    const campo = h("input", { class: "campo-testo", type: "text", value: u.nome, maxlength: 14, "aria-label": T.uova.comeSiChiama, autocomplete: "off", "data-id": "nome", enterkeyhint: "done" });
    const errore = h("p", { class: "errore", role: "alert" });
    let k = seme % NOMI.length;
    const inizia = () => {
      const n = pulisciNome(campo.value);
      if (!n) {
        errore.textContent = T.uova.nomeSbagliato;
        campo.focus();
        return;
      }
      suona("si");
      fatto(nuovaPartita(seme, i, n));
    };
    svuota(dove,
      h("form", { style: "display:grid;gap:12px", onsubmit: (e: Event) => { e.preventDefault(); inizia(); } },
        h("h2", null, `${T.uova.nato} ${T.uova.comeSiChiama}`), campo, h("p", { class: "tenue" }, T.uova.aiutoNome), errore,
        bottone(T.uova.alternative, () => { campo.value = NOMI[(k = (k + 7) % NOMI.length)]!; errore.textContent = ""; }, { icona: "dado", tipo: "piccolo" }),
        bottone(T.uova.comincia, inizia, { tipo: "forte largo", id: "comincia" })));
  };

  scelta();
}
