/** Città provvisoria della fase 3: blocchi colorati visti dall'alto. */
import { disegnaPelosetto, type Ctx } from "../pet/disegno";
import { NOME_LUOGO } from "../data/testi";
import { faseCrescita } from "../sim/giornata";
import { EDIFICI, LATO, LIBERA } from "./mappa";
import type { Vista } from "./vista";
import { LUOGHI, type LuogoId } from "../sim/tipi";

export async function creaVistaSemplice(el: HTMLElement): Promise<Vista> {
  const cv = document.createElement("canvas");
  el.append(cv);
  const ctx = cv.getContext("2d") as Ctx;
  const v: Vista = {
    onTocca: () => {}, trova() {}, zoom() {}, margine() {}, rinfresca() {}, distruggi: () => cv.remove(),
    aggiorna(s, o, t) {
      const w = (cv.width = el.clientWidth * 2), a = (cv.height = el.clientHeight * 2), k = Math.min(w, a) / LATO;
      ctx.fillStyle = "#9fd08a";
      ctx.fillRect(0, 0, w, a);
      ctx.translate(0, a * 0.1);
      LIBERA.forEach((l, i) => { if (l) { ctx.fillStyle = "#e9d8b4"; ctx.fillRect((i % LATO) * k, Math.floor(i / LATO) * k, k + 1, k + 1); } });
      for (const e of EDIFICI) { ctx.fillStyle = e.luogo ? "#c96f4a" : "#6fa55f"; ctx.fillRect(e.x * k, e.y * k, e.lato * k, e.lato * k); }
      ctx.fillStyle = "#3b1f33";
      ctx.font = `700 ${k * 0.8}px sans-serif`;
      for (const e of EDIFICI) if (e.luogo && LUOGHI.includes(e.luogo)) ctx.fillText(NOME_LUOGO[e.luogo as LuogoId], e.x * k, (e.y + 1) * k);
      for (const f of o.tutti(t).sort((p, q) => p.y - q.y)) {
        const c = f.id === "io" ? s.io : s.compagni.find((x) => x.id === f.id)!;
        ctx.save();
        ctx.translate(f.x * k, f.y * k);
        ctx.scale(k / 55, k / 55);
        disegnaPelosetto(ctx, c.dna, { fase: f.id === "io" ? faseCrescita(s.giorno) : 1, espressione: f.espressione, posa: { t, passo: f.passo === null ? undefined : f.passo % 1 } });
        if (f.fumetto) { ctx.fillStyle = "#3b1f33"; ctx.font = "700 26px sans-serif"; ctx.fillText(f.fumetto, -60, -130); }
        ctx.restore();
      }
    },
  };
  return v;
}
