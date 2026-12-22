/** Piccole tele nell'interfaccia: ritratti fermi e scene animate. */
import { disegnaPelosetto, misure, TAGLIA, type Ctx, type OpzioniDisegno } from "../pet/disegno";
import type { DNA } from "../pet/dna";
import { h, riduciMoto } from "./dom";

export function tela(w: number, a: number, classe = ""): { el: HTMLCanvasElement; ctx: Ctx } {
  const el = h("canvas", { class: classe, style: `width:${w}px;height:${a}px` });
  const d = Math.min(3, devicePixelRatio || 1);
  el.width = Math.round(w * d);
  el.height = Math.round(a * d);
  const ctx = el.getContext("2d")!;
  ctx.scale(el.width / w, el.height / a);
  return { el, ctx };
}

/** Ritratto fermo, inquadrato sulla faccia. */
export function ritratto(d: DNA, lato: number, o: OpzioniDisegno = {}): HTMLCanvasElement {
  const { el, ctx } = tela(lato, lato, "ritratto");
  const fase = o.fase ?? 3;
  const m = misure(d, fase);
  const k = (lato / ((m.H + m.gambe + 34) * TAGLIA[fase]!)) * 0.98;
  ctx.translate(lato / 2, lato * 0.985);
  ctx.scale(k, k);
  disegnaPelosetto(ctx, d, { ...o, fase });
  el.setAttribute("role", "presentation");
  return el;
}

/** Anima una tela finché resta nella pagina. Con "riduci movimento" disegna un solo fotogramma. */
export function anima(w: number, a: number, disegna: (ctx: Ctx, t: number) => void, classe = "", sempre = false): HTMLCanvasElement {
  const { el, ctx } = tela(w, a, classe);
  const inizio = performance.now();
  let visto = false;
  const giro = (ora: number) => {
    if (el.isConnected) visto = true;
    else if (visto) return;
    ctx.clearRect(0, 0, w, a);
    ctx.save();
    disegna(ctx, Math.max(0, ora - inizio) / 1000);
    ctx.restore();
    if (sempre || !riduciMoto()) requestAnimationFrame(giro);
  };
  giro(inizio);
  return el;
}

/** Il pelosetto vivo: respira, sbatte le palpebre, muove le orecchie. */
export function vivo(d: DNA, w: number, a: number, o: OpzioniDisegno = {}): HTMLCanvasElement {
  const fase = o.fase ?? 3;
  const m = misure(d, fase);
  const k = Math.min(a / ((m.H + m.gambe + 42) * TAGLIA[fase]!), w / ((m.W * 2 + 66) * TAGLIA[fase]!));
  return anima(w, a, (ctx, t) => {
    ctx.translate(w / 2, a - 8 * k);
    ctx.scale(k, k);
    const c = t % 3.7;
    disegnaPelosetto(ctx, d, { ...o, fase, ombra: true, posa: { t, palpebre: c > 3.5 ? 1 : 0, guarda: [Math.sin(t * 0.7) * 0.6, 0], ...o.posa } });
  });
}
