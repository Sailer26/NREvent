import type { Espressione } from "../sim/tipi";
import { VESTITI } from "../data/negozio";
import { tono, type DNA } from "./dna";
import type { Ctx, Misure } from "./disegno";

interface Corpo {
  m: Misure;
  d: DNA;
  e: Espressione;
  t: number;
  spalle: boolean;
}

const COLORE = Object.fromEntries(VESTITI.map((v) => [v.id, v.colore]));

const riga = (ctx: Ctx, colore: string, linea = tono(colore, -0.5), w = 1.8) => {
  ctx.fillStyle = colore;
  ctx.fill();
  ctx.strokeStyle = linea;
  ctx.lineWidth = w;
  ctx.stroke();
};

/** Fascia attorno al corpo tra due quote, che segue la sagoma. */
function fascia(ctx: Ctx, m: Misure, alto: number, basso: number, fuori = 2.5) {
  const n = 8;
  const y = (v: number) => m.cy - (v * m.H) / 2;
  ctx.beginPath();
  ctx.moveTo(-(m.lato(alto) + fuori), y(alto));
  ctx.quadraticCurveTo(0, y(alto) + 9, m.lato(alto) + fuori, y(alto));
  for (let i = 1; i <= n; i++) {
    const v = alto + ((basso - alto) * i) / n;
    ctx.lineTo(m.lato(v) + fuori, y(v));
  }
  ctx.quadraticCurveTo(0, y(basso) + 9, -(m.lato(basso) + fuori), y(basso));
  for (let i = n - 1; i >= 0; i--) {
    const v = alto + ((basso - alto) * i) / n;
    ctx.lineTo(-(m.lato(v) + fuori), y(v));
  }
  ctx.closePath();
}

export function disegnaVestito(ctx: Ctx, id: string, strato: "dietro" | "corpo" | "sopra", b: Corpo): void {
  const { m, spalle } = b;
  const col = COLORE[id];
  if (!col) return;
  const cima = m.cima;
  const quota = (v: number) => m.cy - (v * m.H) / 2;
  const collo = -0.2;

  if (strato === "dietro") {
    if (id === "mantello") {
      const o = Math.sin(b.t * 3) * 2.5;
      const w = m.lato(0) + 9;
      ctx.beginPath();
      ctx.moveTo(-m.lato(collo) * 0.92, quota(collo) - 4);
      ctx.quadraticCurveTo(-w - 8, m.cy + m.H * 0.2, -w - 5 + o, -3);
      ctx.quadraticCurveTo(-w * 0.5, -9, 0 + o, -2);
      ctx.quadraticCurveTo(w * 0.5, -9, w + 5 + o, -3);
      ctx.quadraticCurveTo(w + 8, m.cy + m.H * 0.2, m.lato(collo) * 0.92, quota(collo) - 4);
      ctx.closePath();
      riga(ctx, col);
    } else if (id === "zainetto") {
      const w = spalle ? m.W * 0.62 : m.lato(0) + 8;
      ctx.beginPath();
      ctx.roundRect(-w, m.cy - m.H * 0.1, w * 2, m.H * 0.42, 9);
      riga(ctx, col);
      if (spalle) {
        ctx.beginPath();
        ctx.roundRect(-w * 0.6, m.cy + m.H * 0.1, w * 1.2, m.H * 0.16, 5);
        riga(ctx, tono(col, 0.25));
      }
    }
    return;
  }

  if (strato === "corpo") {
    if (id === "salopette") {
      fascia(ctx, m, -0.42, -0.93, 2.2);
      riga(ctx, col);
      const w = m.W * 0.46, y = quota(-0.12);
      ctx.beginPath();
      ctx.moveTo(-w, quota(-0.42) + 8);
      ctx.lineTo(-w * 0.86, y);
      ctx.quadraticCurveTo(0, y + 4, w * 0.86, y);
      ctx.lineTo(w, quota(-0.42) + 8);
      riga(ctx, col);
      ctx.fillStyle = col;
      ctx.fillRect(-w + 1, quota(-0.42) + 4, w * 2 - 2, 6);
      ctx.strokeStyle = col;
      ctx.lineWidth = 5;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * w * 0.72, y + 2);
        ctx.lineTo(s * m.lato(0.06) * 0.95, quota(0.06));
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(s * w * 0.68, y + 5, 2.4, 0, 7);
        ctx.fillStyle = "#f4cf5c";
        ctx.fill();
      }
      ctx.beginPath();
      ctx.roundRect(-7, y + 10, 14, 9, 3);
      riga(ctx, tono(col, 0.16), tono(col, -0.4), 1.3);
    } else if (id === "maglia" || id === "impermeabile") {
      const basso = id === "maglia" ? -0.78 : -0.94;
      fascia(ctx, m, -0.16, basso, 3);
      riga(ctx, col, tono(col, -0.45));
      ctx.save();
      fascia(ctx, m, -0.16, basso, 3);
      ctx.clip();
      if (id === "maglia") {
        ctx.strokeStyle = "#c8413a";
        ctx.lineWidth = 4.5;
        for (const v of [-0.3, -0.5, -0.7]) {
          ctx.beginPath();
          ctx.moveTo(-m.W * 1.4, quota(v));
          ctx.quadraticCurveTo(0, quota(v) + 11, m.W * 1.4, quota(v));
          ctx.stroke();
        }
      } else if (!spalle) {
        ctx.strokeStyle = tono(col, -0.35);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, quota(-0.12));
        ctx.lineTo(0, 0);
        ctx.stroke();
        for (const v of [-0.4, -0.62, -0.84]) {
          ctx.beginPath();
          ctx.arc(4.5, quota(v) + 4, 2.2, 0, 7);
          ctx.fillStyle = tono(col, -0.5);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    return;
  }

  // Sopra a tutto
  const y = quota(collo), w = m.lato(collo) + 2.5;
  switch (id) {
    case "sciarpa": {
      fascia(ctx, m, collo + 0.06, collo - 0.12, 3.5);
      riga(ctx, col);
      ctx.beginPath();
      ctx.roundRect(m.W * 0.3, y + 7, 11, 22, 3);
      riga(ctx, col);
      ctx.fillStyle = "#fbe6c0";
      ctx.fillRect(m.W * 0.3 + 1, y + 12, 9, 3.6);
      ctx.fillRect(m.W * 0.3 + 1, y + 20, 9, 3.6);
      break;
    }
    case "papillon":
      if (spalle) break;
      ctx.save();
      ctx.translate(0, y + 5);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * 7, -9, s * 14, -7);
        ctx.quadraticCurveTo(s * 16, 0, s * 14, 7);
        ctx.quadraticCurveTo(s * 7, 9, 0, 0);
        riga(ctx, col);
        ctx.fillStyle = "#fff";
        for (const [a, c] of [[9, -2.5], [11, 3]] as const) {
          ctx.beginPath();
          ctx.arc(s * a, c, 1.3, 0, 7);
          ctx.fill();
        }
      }
      ctx.beginPath();
      ctx.arc(0, 0, 3.4, 0, 7);
      riga(ctx, tono(col, 0.2), tono(col, -0.5));
      ctx.restore();
      break;
    case "campanella":
      ctx.strokeStyle = "#a63b34";
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(-w, y);
      ctx.quadraticCurveTo(0, y + 11, w, y);
      ctx.stroke();
      if (!spalle) {
        ctx.beginPath();
        ctx.arc(0, y + 10, 5.6, 0, 7);
        riga(ctx, col);
        ctx.beginPath();
        ctx.moveTo(-4, y + 11);
        ctx.lineTo(4, y + 11);
        ctx.moveTo(0, y + 11);
        ctx.lineTo(0, y + 14);
        ctx.stroke();
      }
      break;
    case "occhiali":
    case "occhialisole": {
      if (spalle) break;
      const n = b.d.occhi.numero;
      const R = m.occhio * (n === 1 ? 1.55 : n === 3 ? 0.88 : 1);
      const dx = n === 1 ? 0 : Math.min(m.lato(0.3) - R * 1.05, R * 1.42 * b.d.occhi.distanza);
      const oy = m.fy + (n === 3 ? 2 : n === 1 ? -1 : 0);
      const sole = id === "occhialisole";
      for (const s of n === 1 ? [0] : [-1, 1]) {
        ctx.beginPath();
        if (sole) ctx.roundRect(s * dx - R * 1.2, oy - R * 0.95, R * 2.4, R * 1.95, [R * 0.35, R * 0.35, R * 0.95, R * 0.95]);
        else ctx.ellipse(s * dx, oy, R * 1.28, R * 1.28, 0, 0, 7);
        ctx.fillStyle = sole ? "rgba(24, 28, 40, 0.93)" : "rgba(220, 240, 255, 0.22)";
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        if (sole) {
          ctx.strokeStyle = "rgba(255,255,255,.55)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(s * dx - R * 0.6, oy + R * 0.2);
          ctx.lineTo(s * dx - R * 0.1, oy - R * 0.5);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      if (n !== 1 && dx > R * 1.28) {
        ctx.moveTo(-dx + R * 1.25, oy - 1);
        ctx.quadraticCurveTo(0, oy - 4, dx - R * 1.25, oy - 1);
      }
      for (const s of [-1, 1]) {
        ctx.moveTo(s * (dx + R * 1.26), oy - 1);
        ctx.lineTo(s * m.lato(0.3), oy - 3);
      }
      ctx.stroke();
      break;
    }
    case "cappellino": {
      const L = Math.max(17, m.lato(0.74) + 1), by = quota(0.72);
      ctx.beginPath();
      ctx.moveTo(-L, by);
      ctx.bezierCurveTo(-L, cima - 17, L, cima - 17, L, by);
      ctx.quadraticCurveTo(0, by + 5, -L, by);
      riga(ctx, col);
      ctx.strokeStyle = tono(col, -0.32);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, cima - 11);
      ctx.quadraticCurveTo(-L * 0.5, cima, -L * 0.45, by + 2);
      ctx.moveTo(0, cima - 11);
      ctx.quadraticCurveTo(L * 0.5, cima, L * 0.45, by + 2);
      ctx.stroke();
      if (!spalle) {
        ctx.beginPath();
        ctx.moveTo(-L * 0.35, by + 1);
        ctx.quadraticCurveTo(L * 0.5, by - 6, L + 13, by + 3);
        ctx.quadraticCurveTo(L * 0.6, by + 8, -L * 0.35, by + 1);
        riga(ctx, tono(col, -0.14));
      }
      ctx.beginPath();
      ctx.arc(0, cima - 11.5, 2.6, 0, 7);
      riga(ctx, "#fbe6c0", tono(col, -0.5), 1.4);
      break;
    }
    case "cuffia": {
      const L = Math.max(17, m.lato(0.68) + 2), by = quota(0.66);
      ctx.beginPath();
      ctx.moveTo(-L, by);
      ctx.bezierCurveTo(-L * 0.95, cima - 21, L * 0.95, cima - 21, L, by);
      ctx.closePath();
      riga(ctx, col);
      ctx.beginPath();
      ctx.roundRect(-L - 2, by - 5, L * 2 + 4, 10, 5);
      riga(ctx, tono(col, 0.32), tono(col, -0.5));
      ctx.strokeStyle = tono(col, -0.12);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = -L + 4; x < L; x += 6) {
        ctx.moveTo(x, by - 3);
        ctx.lineTo(x, by + 3);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, cima - 17, 7.5, 0, 7);
      riga(ctx, "#fff3dc", tono(col, -0.5));
      break;
    }
    case "paglia": {
      const L = Math.max(16, m.lato(0.78)), by = quota(0.74);
      ctx.beginPath();
      ctx.ellipse(0, by, L + 15, 7.5, 0, 0, 7);
      riga(ctx, col);
      ctx.beginPath();
      ctx.moveTo(-L * 0.86, by - 1);
      ctx.bezierCurveTo(-L * 0.86, cima - 19, L * 0.86, cima - 19, L * 0.86, by - 1);
      ctx.quadraticCurveTo(0, by + 5, -L * 0.86, by - 1);
      riga(ctx, tono(col, 0.18), tono(col, -0.5));
      ctx.strokeStyle = "#b8423a";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-L * 0.84, by - 4);
      ctx.quadraticCurveTo(0, by + 2, L * 0.84, by - 4);
      ctx.stroke();
      break;
    }
    case "corona": {
      const L = 15, by = cima + 5;
      ctx.beginPath();
      ctx.moveTo(-L, by);
      ctx.lineTo(-L - 2, by - 19);
      ctx.lineTo(-L * 0.48, by - 10);
      ctx.lineTo(0, by - 23);
      ctx.lineTo(L * 0.48, by - 10);
      ctx.lineTo(L + 2, by - 19);
      ctx.lineTo(L, by);
      ctx.quadraticCurveTo(0, by + 5, -L, by);
      riga(ctx, col);
      for (const [x, k] of [[-7, "#d9483b"], [0, "#3f7fc0"], [7, "#d9483b"]] as const) {
        ctx.beginPath();
        ctx.arc(x, by - 3 + (x === 0 ? 1 : 0), 2, 0, 7);
        ctx.fillStyle = k;
        ctx.fill();
      }
      break;
    }
  }
}
