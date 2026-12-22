import type { Ctx } from "../pet/disegno";
import { tono } from "../pet/dna";
import { hash } from "../sim/rng";
import { iso, ISOLATI_MAPPA, LATO, PASSO, type Punto } from "./mappa";

export const BORDO = 0.7;
/** Riquadro del terreno in pixel isometrici. */
export const RIQUADRO = (() => {
  const s = iso(-BORDO, LATO + BORDO)[0], d = iso(LATO + BORDO, -BORDO)[0], a = iso(-BORDO, -BORDO)[1], b = iso(LATO + BORDO, LATO + BORDO)[1] + 46;
  return { x: s - 6, y: a - 6, w: d - s + 12, h: b - a + 12 };
})();

export function disegnaTerreno(c: Ctx): void {
  const poli = (col: string, ...p: Punto[]) => {
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = col;
    c.fill();
  };
  const quadro = (col: string, x0: number, y0: number, x1: number, y1: number, r = 0) => {
    if (!r) return poli(col, iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1));
    c.beginPath();
    const p = (x: number, y: number) => iso(x, y);
    c.moveTo(...p(x0 + r, y0));
    c.lineTo(...p(x1 - r, y0));
    c.quadraticCurveTo(...p(x1, y0), ...p(x1, y0 + r));
    c.lineTo(...p(x1, y1 - r));
    c.quadraticCurveTo(...p(x1, y1), ...p(x1 - r, y1));
    c.lineTo(...p(x0 + r, y1));
    c.quadraticCurveTo(...p(x0, y1), ...p(x0, y1 - r));
    c.lineTo(...p(x0, y0 + r));
    c.quadraticCurveTo(...p(x0, y0), ...p(x0 + r, y0));
    c.fillStyle = col;
    c.fill();
  };
  const a = -BORDO, b = LATO + BORDO;
  const giu = ([x, y]: Punto, z: number): Punto => [x, y + z];
  // Zolla: terra sotto, erba sopra
  poli("#a5683f", iso(a, b), iso(b, b), giu(iso(b, b), 40), giu(iso(a, b), 40));
  poli("#7d4a30", iso(b, b), iso(b, a), giu(iso(b, a), 40), giu(iso(b, b), 40));
  poli("#6da947", iso(a, b), iso(b, b), giu(iso(b, b), 9), giu(iso(a, b), 9));
  poli("#558a3a", iso(b, b), iso(b, a), giu(iso(b, a), 9), giu(iso(b, b), 9));
  quadro("#93cc62", a, a, b, b);
  // Strade
  const pietra = "#f0dcb4", bordo = "#cfae7c";
  for (let i = 0; i < LATO; i += PASSO) {
    quadro(bordo, -0.02, i - 0.06, LATO + 0.02, i + 1.06);
    quadro(bordo, i - 0.06, -0.02, i + 1.06, LATO + 0.02);
  }
  for (let i = 0; i < LATO; i += PASSO) {
    quadro(pietra, 0.04, i + 0.02, LATO - 0.04, i + 0.98);
    quadro(pietra, i + 0.02, 0.04, i + 0.98, LATO - 0.04);
  }
  for (let y = 0; y < LATO; y++) for (let x = 0; x < LATO; x++) {
    if (x % PASSO && y % PASSO) continue;
    const h = hash(x, y, "pietra");
    for (let k = 0; k < 4; k++) if ((h >> k) & 1) {
      const u = x + 0.08 + (k % 2) * 0.46, v = y + 0.08 + (k >> 1) * 0.46;
      quadro((h >> (k + 4)) & 1 ? "#e6cf9f" : "#f7e8c6", u, v, u + 0.38, v + 0.38, 0.1);
    }
    if (x % PASSO === 0 && y % PASSO === 0) {
      quadro("#e2bd84", x + 0.12, y + 0.12, x + 0.88, y + 0.88, 0.35);
      quadro("#f7e8c6", x + 0.27, y + 0.27, x + 0.73, y + 0.73, 0.2);
    }
  }
  // Isolati
  for (const { tipo, x, y } of ISOLATI_MAPPA) {
    const X = x + 5, Y = y + 5;
    switch (tipo) {
      case "piazza":
        quadro("#dfc08c", x, y, X, Y, 0.2);
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) quadro((i + j) % 2 ? "#f3e1bb" : "#e9cf9b", x + i + 0.04, y + j + 0.04, x + i + 0.96, y + j + 0.96, 0.08);
        break;
      case "campo": {
        quadro("#5fae4a", x, y, X, Y, 0.15);
        for (let i = 0; i < 5; i += 2) quadro("#6dbb55", x + i, y, x + i + 1, Y);
        c.strokeStyle = "#fffdf2";
        c.lineWidth = 2.4;
        const via = (...p: Punto[]) => {
          c.beginPath();
          p.forEach((q, i) => (i ? c.lineTo(...iso(...q)) : c.moveTo(...iso(...q))));
          c.stroke();
        };
        via([x + 0.3, y + 0.3], [X - 0.3, y + 0.3], [X - 0.3, Y - 0.3], [x + 0.3, Y - 0.3], [x + 0.3, y + 0.3]);
        via([x + 2.5, y + 0.3], [x + 2.5, Y - 0.3]);
        c.beginPath();
        const [cx, cy] = iso(x + 2.5, y + 2.5);
        c.ellipse(cx, cy, 32, 16, 0, 0, 7);
        c.stroke();
        via([x + 0.3, y + 1.5], [x + 1.1, y + 1.5], [x + 1.1, y + 3.5], [x + 0.3, y + 3.5]);
        via([X - 0.3, y + 1.5], [X - 1.1, y + 1.5], [X - 1.1, y + 3.5], [X - 0.3, y + 3.5]);
        break;
      }
      case "orto":
        quadro("#a9cf6b", x, y, X, Y, 0.2);
        // Aiuole
        for (const [dx, dy, w, d, col] of [[2.3, 0.2, 1.5, 0.62, "#e9782f"], [2.3, 1.1, 1.5, 0.62, "#d9483b"], [0.2, 2.35, 1.6, 0.62, "#7fb654"], [0.2, 3.2, 1.6, 0.62, "#a96bb0"], [2.3, 2.05, 1.5, 0.62, "#f0c23a"], [2.3, 3, 1.5, 0.62, "#7fb654"]] as const) {
          quadro("#6b4027", x + dx, y + dy, x + dx + w, y + dy + d, 0.12);
          quadro("#8a5a3c", x + dx + 0.05, y + dy + 0.02, x + dx + w - 0.05, y + dy + d - 0.1, 0.1);
          for (let i = 0; i < 4; i++) {
            const [px, py] = iso(x + dx + 0.22 + i * ((w - 0.4) / 3), y + dy + 0.28);
            c.fillStyle = "#4c8a3d";
            for (const k of [-1, 0, 1]) {
              c.beginPath();
              c.ellipse(px + k * 4, py - 6, 2.6, 6, k * 0.5, 0, 7);
              c.fill();
            }
            c.beginPath();
            c.arc(px, py - 2, 3.8, 0, 7);
            c.fillStyle = col;
            c.fill();
            c.strokeStyle = tono(col, -0.5);
            c.lineWidth = 1;
            c.stroke();
          }
        }
        break;
      case "parco": {
        quadro("#86c456", x, y, X, Y, 0.3);
        const [cx, cy] = iso(x + 2.6, y + 2.6);
        c.beginPath();
        c.ellipse(cx, cy, 44, 21, 0.08, 0, 7);
        c.fillStyle = "#e6cf9f";
        c.fill();
        c.beginPath();
        c.ellipse(cx, cy + 1, 38, 17, 0.08, 0, 7);
        c.fillStyle = "#5db9d2";
        c.fill();
        c.beginPath();
        c.ellipse(cx - 8, cy - 3, 20, 6, 0.08, 0, 7);
        c.fillStyle = "#93dbe8";
        c.fill();
        for (const [dx, dy] of [[14, 5], [-20, 6]] as const) {
          c.beginPath();
          c.ellipse(cx + dx, cy + dy, 6, 3, 0, 0.4, 6);
          c.lineTo(cx + dx, cy + dy);
          c.fillStyle = "#4c9a4a";
          c.fill();
        }
        break;
      }
      default:
        quadro(tipo === "bosco" ? "#6fb04a" : "#a5d873", x, y, X, Y, 0.25);
        if (tipo !== "bosco" && tipo !== "case") {
          // Il cortile davanti ai luoghi
          quadro("#ecd6a8", x + 0.1, y + 3.95, X, Y, 0.15);
          quadro("#ecd6a8", x + 3.95, y + 0.1, X, Y, 0.15);
        } else if (tipo === "case") {
          quadro("#ecd6a8", x + 0.1, y + 2.02, X, y + 2.7, 0.15);
          quadro("#ecd6a8", x + 2.05, y + 0.1, x + 2.7, Y, 0.15);
        }
    }
    // Ciuffi d'erba e fiorellini
    if (tipo !== "piazza" && tipo !== "campo") for (let i = 0; i < 9; i++) {
      const h = hash(x, y, i, "fiore");
      const px = x + 0.15 + ((h % 97) / 97) * 1.6 + (i % 3) * 1.2, py = y + 0.15 + (((h >> 8) % 97) / 97) * 1.6 + (i % 2) * 1.9;
      const [u, v] = iso(px, py);
      c.fillStyle = "#6fa93f";
      c.beginPath();
      c.moveTo(u - 4, v); c.lineTo(u - 3, v - 5); c.lineTo(u - 1, v - 1); c.lineTo(u + 1, v - 7); c.lineTo(u + 2, v - 1); c.lineTo(u + 5, v - 4); c.lineTo(u + 4, v);
      c.fill();
      if (h % 3 === 0) {
        c.fillStyle = ["#fffdf2", "#ffc53d", "#f08a9b"][h % 7 % 3]!;
        c.beginPath();
        c.arc(u + 1, v - 8, 2.4, 0, 7);
        c.fill();
      }
    }
  }
}

/** Le porte del campo: stanno sul terreno ma davanti a chi ci passa dietro. */
export function disegnaPorta(c: Ctx, x: number, y0: number, y1: number): void {
  const h = 27;
  const p = (y: number, z: number): Punto => {
    const [a, b] = iso(x, y);
    return [a, b - z];
  };
  c.strokeStyle = "rgba(255, 253, 242, .65)";
  c.lineWidth = 1;
  c.beginPath();
  for (let i = 0; i <= 8; i++) {
    const y = y0 + ((y1 - y0) * i) / 8;
    c.moveTo(...p(y, 0)); c.lineTo(...p(y, h));
    if (i < 6) {
      c.moveTo(...p(y0, (h * i) / 5)); c.lineTo(...p(y1, (h * i) / 5));
    }
  }
  c.stroke();
  for (const [col, w] of [["#8a8398", 5.5], ["#fffdf2", 3.5]] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(...p(y0, 0)); c.lineTo(...p(y0, h)); c.lineTo(...p(y1, h)); c.lineTo(...p(y1, 0));
    c.stroke();
  }
}
