/** L'interno della casa e i mobili, con lo stesso pennello isometrico della città. */
import { CASE } from "../data/negozio";
import type { Ctx } from "../pet/disegno";
import { tono } from "../pet/dna";
import { mobile } from "../sim/economia";
import { hash } from "../sim/rng";
import type { Arredo } from "../sim/tipi";
import { arco, LINEA, Penna } from "./edifici";
import { iso } from "./mappa";

export const MURO = 92;

/** Pavimento e pareti di fondo per il livello di casa. */
export function disegnaStanza(ctx: Ctx, livello: number): void {
  const k = new Penna(ctx, false), L = CASE[livello]!.lato;
  const stile = [
    { muro: "#ffdb94", pav: ["#f3d49a", "#ecc886"], bordo: "#d98a3d" },
    { muro: "#e2a467", pav: ["#d99a5c", "#cf8d4f"], bordo: "#8f5a2c" },
    { muro: "#cfa673", pav: ["#b9824e", "#ad7642"], bordo: "#7a4a2c" },
    { muro: "#f7cf8f", pav: ["#d98e5f", "#cf8252"], bordo: "#8f4a2c" },
    { muro: "#a8d5c4", pav: ["#e3b079", "#daa56c"], bordo: "#8a5a3c" },
  ][livello]!;
  // Base spessa
  k.blocco(-0.12, -0.12, L + 0.12, L + 0.12, -12, 0, stile.bordo, stile.bordo);
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) k.poli(stile.pav[(x + y) % 2]!, [k.p(x, y), k.p(x + 1, y), k.p(x + 1, y + 1), k.p(x, y + 1)]);
  if (livello === 0) {
    // Paglia e sbarre
    ctx.strokeStyle = "#dfae5e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 46; i++) {
      const [a, b] = iso(((hash(i, "px") % 100) / 100) * (L - 0.4) + 0.2, ((hash(i, "py") % 100) / 100) * (L - 0.4) + 0.2);
      const g = (hash(i, "pa") % 314) / 100;
      ctx.moveTo(a, b);
      ctx.lineTo(a + Math.cos(g) * 9, b + Math.sin(g) * 4.5);
    }
    ctx.stroke();
    ctx.strokeStyle = "#a8803f";
    ctx.lineCap = "round";
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i <= L * 2; i++) for (const [x, y] of [[i / 2, 0], [0, i / 2]] as const) {
      // La porta spalancata sul lato destro
      if (y === 0 && i > 4 && i < 7) continue;
      ctx.moveTo(...k.p(x, y));
      ctx.lineTo(...k.p(x, y, MURO));
    }
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (const z of [8, MURO]) {
      ctx.moveTo(...k.p(0, L, z));
      ctx.lineTo(...k.p(0, 0, z));
      ctx.lineTo(...k.p(z === 8 ? 2 : L, 0, z));
      if (z === 8) {
        ctx.moveTo(...k.p(3.5, 0, z));
        ctx.lineTo(...k.p(L, 0, z));
      }
    }
    ctx.stroke();
    return;
  }
  const l = tono(stile.muro, -0.5);
  k.poli(tono(stile.muro, -0.14), [k.p(0, L), k.p(0, 0), k.p(0, 0, MURO), k.p(0, L, MURO)], l);
  k.poli(stile.muro, [k.p(0, 0), k.p(L, 0), k.p(L, 0, MURO), k.p(0, 0, MURO)], l);
  for (const q of ["s", "d"] as const) k.faccia(q, 0, 0, q === "s" ? L : 0, q === "s" ? 0 : L, MURO, (c, w) => {
    const scuro = tono(stile.muro, q === "s" ? -0.12 : -0.27);
    c.strokeStyle = scuro;
    c.fillStyle = scuro;
    if (livello <= 2) {
      c.lineWidth = 1.8;
      c.beginPath();
      if (livello === 1) for (let i = 1; i < 6; i++) { c.moveTo(0, (i * MURO) / 6); c.lineTo(w, (i * MURO) / 6); }
      else for (let i = 1; i < w / 20; i++) { c.moveTo(i * 20 + (i % 2) * 3, 0); c.lineTo(i * 20 - (i % 2) * 3, MURO); }
      c.stroke();
    } else {
      for (let i = 0; i < w / 24; i++) for (let j = 0; j < 4; j++) {
        c.beginPath();
        if (livello === 3) c.arc(i * 24 + (j % 2) * 12 + 6, j * 19 + 11, 2.6, 0, 7);
        else c.ellipse(i * 24 + (j % 2) * 12 + 6, j * 19 + 11, 2.2, 5, j % 2 ? 0.6 : -0.6, 0, 7);
        c.fill();
      }
      k.rett(c, livello === 3 ? "#fff4dc" : "#fffaf0", 0, MURO - 12, w, 12, 0, l);
    }
    const n = livello >= 3 ? 2 : 1;
    if (livello >= 2) for (let i = 0; i < n; i++) {
      const x = w * (n === 1 ? 0.5 : i ? 0.72 : 0.28) - 19;
      if (q === "d" && i && livello === 3) {
        // Un quadro storto
        c.save();
        c.translate(x + 18, 34);
        c.rotate(0.09);
        k.rett(c, "#8a5a3c", -17, -15, 34, 30, 2, LINEA);
        k.rett(c, "#9fd6e0", -13, -11, 26, 22);
        k.rett(c, "#6fb04a", -13, 3, 26, 8);
        k.rett(c, "#d1451d", -5, -4, 10, 9);
        c.restore();
        continue;
      }
      k.rett(c, "#fff4dc", x - 4, 16, 46, 44, 4, l);
      k.rett(c, "#9ad4e6", x, 20, 38, 36, 2);
      k.rett(c, "#86c456", x, 44, 38, 12);
      k.rett(c, "#fff4dc", x + 17.5, 20, 3, 36);
      k.rett(c, "#fff4dc", x, 36, 38, 3);
      k.rett(c, "#e4572e", x - 6, 14, 11, 46, 3);
      k.rett(c, "#e4572e", x + 33, 14, 11, 46, 3);
      k.rett(c, "#8a5a3c", x - 10, 11, 58, 4, 2);
    }
  });
}

/** Altezza di ogni mobile, per l'inquadratura e per capire cosa si tocca. */
export const ALTEZZA: Record<string, number> = {
  cuscino: 14, ciotola: 12, tappeto: 0, pianta: 58, palla: 24, lampada: 70, sgabello: 26, letto: 34, tavolo: 36, libreria: 78, stuoia: 0, poltrona: 46,
  stufa: 84, baule: 30, tamburo: 34, divano: 44, orologio: 86, acquario: 56, pianoforte: 58, telescopio: 68,
};

export function disegnaMobile(ctx: Ctx, tipo: string, x: number, y: number, t = 0): void {
  const k = new Penna(ctx, false), { c } = k;
  const m = mobile(tipo);
  if (!m) return;
  const cx = x + m.w / 2, cy = y + m.d / 2;
  const om = (r: number, ry = r / 2) => k.ovale("rgba(45, 26, 60, .2)", cx + 0.1, cy, 0, r, ry);
  const cil = (z0: number, z1: number, r: number, col: string, cima = tono(col, 0.25), px = cx, py = cy) => {
    k.poli(col, [...arco(k.p(px, py, z1), r, r / 2, 0, Math.PI), ...arco(k.p(px, py, z0), r, r / 2, Math.PI, 0)], tono(col, -0.55));
    k.ovale(cima, px, py, z1, r, r / 2, tono(col, -0.55));
  };
  const gambe = (x0: number, y0: number, x1: number, y1: number, z: number, col: string) => {
    for (const [a, b] of [[x0, y0], [x1 - 0.09, y0], [x0, y1 - 0.09], [x1 - 0.09, y1 - 0.09]] as const) k.blocco(a, b, a + 0.09, b + 0.09, 0, z, col);
  };
  switch (tipo) {
    case "cuscino":
      om(27);
      k.ovale("#8f3f78", cx, cy, 5, 25, 14, LINEA);
      k.ovale("#c95f9f", cx, cy, 9, 24, 12);
      k.ovale("#e487bb", cx, cy, 11, 14, 6);
      k.ovale("#ffc53d", cx, cy, 11, 3, 2);
      break;
    case "ciotola":
      om(17);
      k.poli("#2f7f86", [...arco(k.p(cx, cy, 10), 14, 7, 0, Math.PI), ...arco(k.p(cx, cy, 1), 17, 8, Math.PI, 0)], LINEA);
      k.ovale("#48a6ad", cx, cy, 10, 14, 7, LINEA);
      k.ovale("#c98a4f", cx, cy, 10, 11, 5);
      k.ovale("#e6b178", cx - 0.05, cy, 11.5, 5, 2.4);
      break;
    case "tappeto":
      k.ovale("#8f2b3e", cx, cy, 0, 60, 30, LINEA);
      k.ovale("#e8b83a", cx, cy, 0.5, 52, 26);
      k.ovale("#d9483b", cx, cy, 1, 45, 22.5);
      k.ovale("#fff0cf", cx, cy, 1.5, 26, 13);
      k.ovale("#2f7f86", cx, cy, 2, 18, 9);
      break;
    case "stuoia":
      for (let i = 0; i < 8; i++) {
        const a = x + 0.1 + i * 0.225;
        k.poli(["#2f7f86", "#fff0cf", "#e4572e", "#ffc53d"][i % 4]!, [k.p(a, y + 0.14), k.p(a + 0.225, y + 0.14), k.p(a + 0.225, y + 0.86), k.p(a, y + 0.86)]);
      }
      k.poli("transparent", [k.p(x + 0.1, y + 0.14), k.p(x + 1.9, y + 0.14), k.p(x + 1.9, y + 0.86), k.p(x + 0.1, y + 0.86)], LINEA);
      break;
    case "pianta": {
      om(17);
      cil(0, 17, 12, "#c96a3d", "#6b4027");
      const [a, b] = k.p(cx, cy, 17);
      for (const [g, r, col] of [[-1.1, 24, "#2f7d5b"], [1.1, 24, "#2f7d5b"], [-0.6, 32, "#4c9a4a"], [0.6, 32, "#4c9a4a"], [0, 38, "#6fb04a"]] as const) {
        c.save();
        c.translate(a, b);
        c.rotate(g + Math.sin(t * 1.3 + g) * 0.03);
        c.beginPath();
        c.moveTo(0, 2);
        c.quadraticCurveTo(-11, -r * 0.55, 0, -r);
        c.quadraticCurveTo(11, -r * 0.55, 0, 2);
        c.fillStyle = col;
        c.fill();
        c.strokeStyle = "#1b4d3a";
        c.lineWidth = 1.4;
        c.stroke();
        c.restore();
      }
      break;
    }
    case "palla": {
      om(12);
      const [a, b] = k.p(cx, cy, 12);
      c.save();
      c.beginPath();
      c.arc(a, b, 12, 0, 7);
      c.fillStyle = "#fff4dc";
      c.fill();
      c.clip();
      c.fillStyle = "#e4572e";
      c.beginPath();
      c.ellipse(a - 11, b, 8, 14, 0, 0, 7);
      c.ellipse(a + 11, b, 8, 14, 0, 0, 7);
      c.fill();
      c.restore();
      c.beginPath();
      c.arc(a, b, 12, 0, 7);
      c.strokeStyle = LINEA;
      c.lineWidth = 1.6;
      c.stroke();
      break;
    }
    case "lampada": {
      om(14);
      cil(0, 4, 12, "#8a5a3c");
      k.blocco(cx - 0.04, cy - 0.04, cx + 0.04, cy + 0.04, 4, 48, "#8a5a3c");
      const [a, b] = k.p(cx, cy, 44);
      const g = c.createRadialGradient(a, b - 8, 4, a, b - 8, 44);
      g.addColorStop(0, "rgba(255,220,120,.6)");
      g.addColorStop(1, "rgba(255,220,120,0)");
      c.fillStyle = g;
      c.fillRect(a - 46, b - 54, 92, 92);
      k.poli("#ffd968", [[a - 17, b], [a + 17, b], [a + 9, b - 24], [a - 9, b - 24]], LINEA, 1.8);
      break;
    }
    case "sgabello":
      om(18);
      gambe(x + 0.25, y + 0.25, x + 0.75, y + 0.75, 19, "#a9632c");
      cil(19, 25, 19, "#d98a4a", "#f0b071");
      break;
    case "letto":
      k.blocco(x + 0.08, y + 0.06, x + 0.94, y + 1.94, 0, 9, "#a9632c");
      k.blocco(x + 0.12, y + 0.1, x + 0.9, y + 1.88, 9, 19, "#fff4dc");
      k.blocco(x + 0.08, y + 0.06, x + 0.94, y + 0.15, 0, 34, "#b9743a");
      k.blocco(x + 0.22, y + 0.24, x + 0.8, y + 0.6, 19, 25, "#fffdf6", "#ffffff");
      k.blocco(x + 0.1, y + 0.78, x + 0.93, y + 1.9, 8, 23, "#3f8fb0", "#6fb9d2");
      for (let i = 0; i < 3; i++) k.poli("#ffd968", [k.p(x + 0.1, y + 0.95 + i * 0.33, 23.3), k.p(x + 0.93, y + 0.95 + i * 0.33, 23.3), k.p(x + 0.93, y + 1.06 + i * 0.33, 23.3), k.p(x + 0.1, y + 1.06 + i * 0.33, 23.3)]);
      break;
    case "tavolo":
      om(27);
      cil(0, 4, 13, "#8a5a3c");
      cil(4, 25, 4, "#8a5a3c");
      cil(25, 30, 27, "#c98a4f", "#e3a868");
      cil(30, 37, 6, "#e4572e", "#7a3a22", cx - 0.12, cy + 0.16);
      break;
    case "libreria":
      k.blocco(x + 0.14, y + 0.08, x + 0.86, y + 0.55, 0, 76, "#a9632c");
      k.faccia("s", x + 0.14, y + 0.08, x + 0.86, y + 0.55, 76, (q, w) => {
        for (let r = 0; r < 3; r++) {
          k.rett(q, "#5e3219", 2, 4 + r * 24, w - 4, 19);
          for (let i = 0; i < 5; i++) {
            const h = 11 + (hash(r, i) % 7);
            if (hash(r, i, 2) % 6) k.rett(q, ["#e4572e", "#ffc53d", "#2f7f86", "#c95f9f", "#8dcb68"][(r * 2 + i) % 5]!, 3 + i * 3.6, 23 + r * 24 - h, 3.2, h);
          }
        }
      });
      break;
    case "poltrona":
      om(30);
      k.blocco(x + 0.12, y + 0.12, x + 0.88, y + 0.88, 3, 16, "#c0453f");
      k.blocco(x + 0.12, y + 0.12, x + 0.88, y + 0.34, 16, 44, "#d1564d");
      k.blocco(x + 0.12, y + 0.3, x + 0.28, y + 0.88, 16, 28, "#d1564d");
      k.blocco(x + 0.3, y + 0.36, x + 0.72, y + 0.86, 16, 21, "#f0a088", "#ffc2ad");
      k.blocco(x + 0.72, y + 0.3, x + 0.88, y + 0.88, 16, 28, "#d1564d");
      break;
    case "divano":
      k.blocco(x + 0.1, y + 0.08, x + 0.9, y + 1.92, 3, 16, "#2c6f78");
      k.blocco(x + 0.1, y + 0.08, x + 0.32, y + 1.92, 16, 42, "#3b8a93");
      k.blocco(x + 0.3, y + 0.08, x + 0.9, y + 0.26, 16, 28, "#3b8a93");
      k.blocco(x + 0.34, y + 0.28, x + 0.88, y + 0.98, 16, 22, "#7cc3c4", "#a2dbd8");
      k.blocco(x + 0.34, y + 1.02, x + 0.88, y + 1.72, 16, 22, "#7cc3c4", "#a2dbd8");
      k.blocco(x + 0.3, y + 1.74, x + 0.9, y + 1.92, 16, 28, "#3b8a93");
      break;
    case "stufa":
      om(26);
      k.blocco(x + 0.2, y + 0.2, x + 0.8, y + 0.8, 4, 44, "#5c6673");
      k.faccia("s", x + 0.2, y + 0.2, x + 0.8, y + 0.8, 44, (q) => {
        k.rett(q, "#2b2f38", 3, 10, 13, 16, 2, "#aab4c0");
        q.fillStyle = `rgba(255, ${140 + Math.sin(t * 9) * 30}, 60, 1)`;
        q.beginPath();
        q.moveTo(5, 25);
        q.quadraticCurveTo(4, 17, 9.500, 12 + Math.sin(t * 7) * 1.5);
        q.quadraticCurveTo(15, 17, 14, 25);
        q.fill();
      });
      cil(44, 84, 5, "#4a5360", "#2b2f38", x + 0.36, y + 0.36);
      break;
    case "baule":
      k.blocco(x + 0.1, y + 0.22, x + 0.9, y + 0.8, 0, 17, "#9a5a2e");
      k.blocco(x + 0.08, y + 0.2, x + 0.92, y + 0.82, 17, 28, "#b9743a");
      for (const a of [0.2, 0.7]) k.blocco(x + a, y + 0.19, x + a + 0.1, y + 0.83, 0, 28.6, "#e8b83a");
      k.faccia("s", x + 0.1, y, x + 0.9, y + 0.82, 22, (q, w) => k.rett(q, "#ffd968", w / 2 - 3, 0, 6, 8, 2, LINEA));
      break;
    case "tamburo":
      om(24);
      cil(2, 28, 22, "#d9483b", "#fff4dc");
      c.strokeStyle = "#ffd968";
      c.lineWidth = 2;
      c.beginPath();
      for (let i = 0; i <= 6; i++) {
        const q = (i / 6) * Math.PI, [a, b] = k.p(cx, cy, i % 2 ? 4 : 27);
        c[i ? "lineTo" : "moveTo"](a + Math.cos(q) * 22, b + Math.sin(q) * 11);
      }
      c.stroke();
      break;
    case "orologio":
      k.blocco(x + 0.28, y + 0.25, x + 0.72, y + 0.68, 0, 62, "#8a4f2a");
      k.blocco(x + 0.22, y + 0.2, x + 0.78, y + 0.73, 58, 82, "#a9632c");
      k.piramide(x + 0.22, y + 0.2, x + 0.78, y + 0.73, 82, 9, "#8a4f2a", 0.03);
      k.faccia("s", x + 0.22, y + 0.2, x + 0.78, y + 0.73, 82, (q) => {
        q.beginPath();
        q.arc(9, 12, 7.5, 0, 7);
        q.fillStyle = "#fffaf0";
        q.fill();
        q.strokeStyle = LINEA;
        q.lineWidth = 1.4;
        q.stroke();
        q.beginPath();
        q.moveTo(9, 7); q.lineTo(9, 12); q.lineTo(12, 13);
        q.stroke();
        k.rett(q, "#4a2614", 4, 30, 10, 36, 2);
        const g = Math.sin(t * 3) * 0.28;
        q.beginPath();
        q.moveTo(9, 30); q.lineTo(9 + Math.sin(g) * 22, 30 + 22);
        q.stroke();
        q.beginPath();
        q.arc(9 + Math.sin(g) * 24, 54, 4, 0, 7);
        q.fillStyle = "#ffd968";
        q.fill();
        q.stroke();
      });
      break;
    case "acquario": {
      k.blocco(x + 0.12, y + 0.2, x + 0.88, y + 0.78, 0, 22, "#8a5a3c");
      k.blocco(x + 0.12, y + 0.2, x + 0.88, y + 0.78, 22, 54, "#69c0d8", "#b8ecf2");
      k.faccia("s", x + 0.12, y + 0.2, x + 0.88, y + 0.78, 54, (q, w) => {
        k.rett(q, "#f0d79a", 1, 27, w - 2, 5);
        k.rett(q, "#4c9a4a", 5, 14, 2.5, 13, 2);
        k.rett(q, "#4c9a4a", 9, 18, 2.5, 9, 2);
        const px = w / 2 + Math.sin(t * 0.9) * 6, v = Math.cos(t * 0.9) >= 0 ? 1 : -1;
        q.fillStyle = "#ff8a3d";
        q.beginPath();
        q.ellipse(px, 11, 4.5, 3, 0, 0, 7);
        q.moveTo(px - v * 3.5, 11);
        q.lineTo(px - v * 8, 8);
        q.lineTo(px - v * 8, 14);
        q.fill();
      });
      break;
    }
    case "pianoforte":
      gambe(x + 0.14, y + 0.16, x + 1.86, y + 0.86, 16, "#3a2b33");
      k.blocco(x + 0.1, y + 0.1, x + 1.9, y + 0.44, 0, 56, "#5a3348");
      k.blocco(x + 0.1, y + 0.44, x + 1.9, y + 0.88, 16, 27, "#6d3f58");
      k.poli("#fffaf0", [k.p(x + 0.16, y + 0.5, 27.5), k.p(x + 1.84, y + 0.5, 27.5), k.p(x + 1.84, y + 0.85, 27.5), k.p(x + 0.16, y + 0.85, 27.5)], LINEA, 1);
      for (let i = 1; i < 14; i++) {
        const a = x + 0.16 + i * 0.12;
        if (i % 7 !== 3 && i % 7) k.poli("#3a2b33", [k.p(a - 0.03, y + 0.5, 28), k.p(a + 0.03, y + 0.5, 28), k.p(a + 0.03, y + 0.7, 28), k.p(a - 0.03, y + 0.7, 28)]);
      }
      k.faccia("s", x + 0.1, y, x + 1.9, y + 0.44, 54, (q, w) => k.rett(q, "#fff4dc", w / 2 - 9, 4, 18, 14, 1, LINEA));
      break;
    case "telescopio": {
      om(20);
      const [a, b] = k.p(cx, cy, 34);
      c.strokeStyle = "#8a5a3c";
      c.lineWidth = 4;
      c.lineCap = "round";
      c.beginPath();
      for (const d of [-15, 0, 15]) { c.moveTo(a, b); c.lineTo(a + d, b + 34 + (d ? -3 : 5)); }
      c.stroke();
      c.save();
      c.translate(a, b - 4);
      c.rotate(-0.7);
      k.rett(c, "#e8b83a", -20, -6, 16, 12, 2, LINEA);
      k.rett(c, "#3b5f9a", -6, -8, 24, 16, 2, LINEA);
      k.rett(c, "#e8b83a", 16, -10, 12, 20, 3, LINEA);
      c.restore();
      break;
    }
  }
}

export interface Ospite {
  x: number;
  y: number;
  disegna: (c: Ctx) => void;
}
/** Mobili e pelosetti in ordine di profondità; prima i tappeti. */
export function disegnaArredi(c: Ctx, arredi: Arredo[], t: number, ospiti: Ospite[] = [], dopo?: (a: Arredo) => void): void {
  const pezzi = arredi.map((a) => {
    const m = mobile(a.tipo)!;
    return { z: (m.piatto ? -100 : 0) + a.x + a.y + (m.w + m.d) / 2, f: () => { dopo?.(a); disegnaMobile(c, a.tipo, a.x, a.y, t); } };
  });
  for (const o of ospiti) pezzi.push({ z: o.x + o.y, f: () => { c.save(); c.translate(...iso(o.x, o.y)); o.disegna(c); c.restore(); } });
  for (const p of pezzi.sort((a, b) => a.z - b.z)) p.f();
}
