/**
 * Edifici, alberi e arredi urbani in isometria, disegnati in Canvas 2D.
 * Origine: l'angolo posteriore della mappa (0,0). Chi chiama trasla dove serve.
 * Strato "luci": solo le finestre accese, da sovrapporre di notte.
 */
import type { Ctx } from "../pet/disegno";
import { tono } from "../pet/dna";
import { iso, type Edificio, type Punto } from "./mappa";

export type Strato = "base" | "luci";
const LUCE = "#ffdf7e";
export const LINEA = "#4a2b3d";

export class Penna {
  constructor(readonly c: Ctx, readonly luci: boolean) {}

  p(x: number, y: number, z = 0): Punto {
    const [a, b] = iso(x, y);
    return [a, b - z];
  }
  poli(col: string, punti: Punto[], linea: string | null = null, w = 1.4) {
    if (this.luci) return;
    const { c } = this;
    c.beginPath();
    punti.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = col;
    c.fill();
    if (linea) {
      c.strokeStyle = linea;
      c.lineWidth = w;
      c.lineJoin = "round";
      c.stroke();
    }
  }
  /** Parallelepipedo: faccia sinistra illuminata, destra in ombra. */
  blocco(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, col: string, cima = tono(col, 0.28)) {
    const l = tono(col, -0.52);
    this.poli(col, [this.p(x0, y1, z0), this.p(x1, y1, z0), this.p(x1, y1, z1), this.p(x0, y1, z1)], l);
    this.poli(tono(col, -0.2), [this.p(x1, y1, z0), this.p(x1, y0, z0), this.p(x1, y0, z1), this.p(x1, y1, z1)], l);
    this.poli(cima, [this.p(x0, y1, z1), this.p(x1, y1, z1), this.p(x1, y0, z1), this.p(x0, y0, z1)], l);
  }
  /** Disegna in piano su una faccia. u verso destra, v verso il basso da quota z. 32 unità = una casella. */
  faccia(quale: "s" | "d", x0: number, y0: number, x1: number, y1: number, z: number, f: (c: Ctx, larga: number) => void) {
    const { c } = this;
    c.save();
    const [ox, oy] = quale === "s" ? this.p(x0, y1, z) : this.p(x1, y1, z);
    c.transform(1, quale === "s" ? 0.5 : -0.5, 0, 1, ox, oy);
    f(c, (quale === "s" ? x1 - x0 : y1 - y0) * 32);
    c.restore();
  }
  rett(c: Ctx, col: string, x: number, y: number, w: number, a: number, r = 0, linea: string | null = null) {
    if (this.luci) return;
    c.beginPath();
    c.roundRect(x, y, w, a, r);
    c.fillStyle = col;
    c.fill();
    if (linea) {
      c.strokeStyle = linea;
      c.lineWidth = 1.2;
      c.stroke();
    }
  }
  finestra(c: Ctx, x: number, y: number, w: number, a: number, ombra: boolean, tonda = false) {
    c.beginPath();
    c.roundRect(x, y, w, a, tonda ? [w / 2, w / 2, 1.5, 1.5] : 1.5);
    if (this.luci) {
      c.fillStyle = LUCE;
      c.fill();
      return;
    }
    c.fillStyle = ombra ? "#4b7f98" : "#8cc9dc";
    c.fill();
    c.strokeStyle = ombra ? "#e3cfae" : "#fff4dc";
    c.lineWidth = 1.8;
    c.stroke();
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + w / 2, y);
    c.lineTo(x + w / 2, y + a);
    c.moveTo(x, y + a / 2);
    c.lineTo(x + w, y + a / 2);
    c.stroke();
  }
  porta(c: Ctx, x: number, y: number, w: number, a: number, col: string) {
    this.rett(c, col, x, y, w, a, 0, tono(col, -0.5));
    this.rett(c, tono(col, 0.25), x + w * 0.18, y + a * 0.12, w * 0.64, a * 0.34, 1);
    this.rett(c, "#ffd76a", x + w * 0.74, y + a * 0.58, 2, 2, 1);
  }
  insegna(c: Ctx, testo: string, x: number, y: number, w: number, a: number, col: string, scritta = "#fff7e4") {
    this.rett(c, col, x, y, w, a, 3, tono(col, -0.5));
    if (this.luci) return;
    c.fillStyle = scritta;
    c.font = `800 ${a * 0.72}px "Grandstander Variable", "Trebuchet MS", sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(testo, x + w / 2, y + a * 0.56, w - 4);
  }
  tenda(c: Ctx, x: number, y: number, w: number, a: number, col: string) {
    if (this.luci) return;
    const n = Math.round(w / 8), k = w / n;
    for (let i = 0; i < n; i++) {
      c.beginPath();
      c.moveTo(x + i * k, y);
      c.lineTo(x + (i + 1) * k, y);
      c.lineTo(x + (i + 1) * k, y + a);
      c.arc(x + (i + 0.5) * k, y + a, k / 2, 0, Math.PI);
      c.closePath();
      c.fillStyle = i % 2 ? "#fff7e4" : col;
      c.fill();
      c.strokeStyle = tono(col, -0.45);
      c.lineWidth = 0.8;
      c.stroke();
    }
  }
  /** Tetto a due falde, con il colmo lungo x (visibile il timpano a destra) o lungo y (timpano a sinistra). */
  falde(x0: number, y0: number, x1: number, y1: number, z: number, h: number, col: string, muro: string, colmo: "x" | "y", g = 0.16) {
    const l = tono(col, -0.5);
    if (colmo === "x") {
      const m = (y0 + y1) / 2;
      this.poli(tono(col, -0.22), [this.p(x0 - g, y0 - g, z - 3), this.p(x1 + g, y0 - g, z - 3), this.p(x1 + g, m, z + h), this.p(x0 - g, m, z + h)], l);
      this.poli(tono(muro, -0.2), [this.p(x1, y1, z), this.p(x1, y0, z), this.p(x1, m, z + h - 3)], tono(muro, -0.5));
      this.poli(col, [this.p(x0 - g, y1 + g, z - 3), this.p(x1 + g, y1 + g, z - 3), this.p(x1 + g, m, z + h), this.p(x0 - g, m, z + h)], l);
      this.tegole(col, (u, v) => this.p(x0 - g + (x1 - x0 + 2 * g) * u, y1 + g + (m - y1 - g) * v, z - 3 + (h + 3) * v));
    } else {
      const m = (x0 + x1) / 2;
      this.poli(tono(col, 0.1), [this.p(x0 - g, y0 - g, z - 3), this.p(x0 - g, y1 + g, z - 3), this.p(m, y1 + g, z + h), this.p(m, y0 - g, z + h)], l);
      this.poli(muro, [this.p(x0, y1, z), this.p(x1, y1, z), this.p(m, y1, z + h - 3)], tono(muro, -0.5));
      this.poli(tono(col, -0.16), [this.p(x1 + g, y1 + g, z - 3), this.p(x1 + g, y0 - g, z - 3), this.p(m, y0 - g, z + h), this.p(m, y1 + g, z + h)], l);
      this.tegole(tono(col, -0.16), (u, v) => this.p(x1 + g + (m - x1 - g) * v, y1 + g + (y0 - y1 - 2 * g) * u, z - 3 + (h + 3) * v));
    }
  }
  private tegole(col: string, q: (u: number, v: number) => Punto) {
    if (this.luci) return;
    const { c } = this;
    c.strokeStyle = tono(col, -0.18);
    c.lineWidth = 1.2;
    c.beginPath();
    for (const v of [0.25, 0.5, 0.75]) {
      c.moveTo(...q(0.02, v));
      c.lineTo(...q(0.98, v));
    }
    c.stroke();
  }
  piramide(x0: number, y0: number, x1: number, y1: number, z: number, h: number, col: string, g = 0.12) {
    const cima = this.p((x0 + x1) / 2, (y0 + y1) / 2, z + h), l = tono(col, -0.5);
    this.poli(col, [this.p(x0 - g, y1 + g, z), this.p(x1 + g, y1 + g, z), cima], l);
    this.poli(tono(col, -0.22), [this.p(x1 + g, y1 + g, z), this.p(x1 + g, y0 - g, z), cima], l);
  }
  ovale(col: string, x: number, y: number, z: number, rx: number, ry: number, linea: string | null = null) {
    if (this.luci) return;
    const { c } = this;
    const [a, b] = this.p(x, y, z);
    c.beginPath();
    c.ellipse(a, b, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
    if (linea) {
      c.strokeStyle = linea;
      c.lineWidth = 1.4;
      c.stroke();
    }
  }
}

/** Ombra a terra: il sole sta dietro a sinistra, le ombre cadono verso destra. */
function ombra(k: Penna, x0: number, y0: number, x1: number, y1: number, h: number) {
  const s = h / 58, q = s * 0.12;
  k.poli("rgba(45, 26, 60, 0.2)", [k.p(x1, y0), k.p(x1 + s, y0 + q), k.p(x1 + s, y1 + q), k.p(x1, y1), k.p(x0, y1)]);
}

// ───────────────────────── Luoghi

function scuola(k: Penna, x: number, y: number, l: number) {
  const X = x + l, Y = y + l, m = "#f0b85a", y0 = y + 0.75;
  ombra(k, x, y0, X, Y, 50);
  k.blocco(x, y0, X, Y, 0, 7, "#b98a6a");
  k.blocco(x, y0, X, Y, 7, 47, m);
  k.faccia("s", x, y0, X, Y, 47, (c, w) => {
    for (const i of [0, 1, 4, 5]) k.finestra(c, 7 + i * ((w - 12) / 6), 9, 11, 17, false);
    k.porta(c, w / 2 - 10, 17, 20, 23, "#a5432f");
  });
  k.faccia("d", x, y0, X, Y, 47, (c, w) => {
    for (let i = 0; i < 4; i++) k.finestra(c, 8 + i * ((w - 10) / 4), 9, 11, 17, true);
  });
  k.falde(x, y0, X, Y, 47, 25, "#c24f38", m, "x");
  // Torretta con l'orologio
  const tx = x + l / 2 - 0.5, ty = Y - 0.95;
  k.blocco(tx, ty, tx + 1, Y + 0.05, 44, 80, tono(m, 0.18));
  k.faccia("s", tx, ty, tx + 1, Y + 0.05, 80, (c) => {
    c.beginPath();
    c.arc(16, 16, 9, 0, 7);
    if (k.luci) {
      c.fillStyle = "#fff0b8";
      c.fill();
      return;
    }
    c.fillStyle = "#fffaf0";
    c.fill();
    c.strokeStyle = LINEA;
    c.lineWidth = 2;
    c.stroke();
    c.beginPath();
    c.moveTo(16, 10);
    c.lineTo(16, 16);
    c.lineTo(20, 18);
    c.stroke();
  });
  k.piramide(tx, ty, tx + 1, Y + 0.05, 80, 24, "#c24f38");
  k.faccia("s", x, y0, X, Y, 47, (c, w) => k.insegna(c, "SCUOLA", w / 2 - 27, 1, 54, 13, "#17766f"));
  bandiera(k, tx + 0.5, ty + 0.5, 104, "#ffc53d");
}
function bandiera(k: Penna, x: number, y: number, z: number, col: string) {
  if (k.luci) return;
  const [a, b] = k.p(x, y, z), { c } = k;
  c.strokeStyle = LINEA;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(a, b + 2);
  c.lineTo(a, b - 18);
  c.stroke();
  k.poli(col, [[a, b - 18], [a + 16, b - 14], [a, b - 8]], tono(col, -0.5));
}

function ristorante(k: Penna, x: number, y: number, l: number) {
  const X = x + l, Y = y + l, m = "#fbe3bd";
  ombra(k, x, y, X, Y, 52);
  k.blocco(x, y, X, Y, 0, 50, m);
  k.faccia("s", x, y, X, Y, 50, (c, w) => {
    k.finestra(c, 8, 21, 30, 19, false);
    k.finestra(c, w - 34, 21, 26, 19, false);
    k.porta(c, w / 2 - 8, 23, 18, 27, "#17766f");
    k.tenda(c, 4, 13, w - 8, 7, "#d1451d");
    k.insegna(c, "RISTORANTE", w / 2 - 39, -3, 78, 14, "#8f2b0e", "#ffe7a8");
  });
  k.faccia("d", x, y, X, Y, 50, (c, w) => {
    k.finestra(c, 12, 20, 30, 19, true);
    k.finestra(c, w - 40, 20, 26, 19, true);
    k.tenda(c, 8, 12, w - 14, 7, "#b43a17");
  });
  k.falde(x, y, X, Y, 50, 27, "#23807a", m, "x");
  // Camino e pentola gigante
  k.blocco(x + 0.7, y + 1.9, x + 1.2, y + 2.4, 52, 86, "#b5654a");
  const cx = x + 2.3, cy = y + 1.75;
  k.ovale("#5c6673", cx, cy, 80, 19, 11, LINEA);
  k.poli("#7d8896", [...arco(k.p(cx, cy, 98), 19, 9, 0, Math.PI), ...arco(k.p(cx, cy, 81), 16, 8, Math.PI, 0)], LINEA);
  k.ovale("#e9782f", cx, cy, 98, 19, 9, LINEA);
  k.ovale("#ffb35c", cx - 0.1, cy, 98, 8, 3.4);
}
export const arco = ([x, y]: Punto, rx: number, ry: number, da: number, a: number): Punto[] =>
  Array.from({ length: 13 }, (_, i) => {
    const q = da + ((a - da) * i) / 12;
    return [x + Math.cos(q) * rx, y + Math.sin(q) * ry];
  });

function officina(k: Penna, x: number, y: number, l: number) {
  const X = x + l, Y = y + l, m = "#7f95b5";
  ombra(k, x, y, X, Y, 58);
  k.blocco(x, y, X, Y, 0, 42, m);
  k.faccia("s", x, y, X, Y, 42, (c, w) => {
    k.rett(c, "#ffc53d", 10, 11, 46, 31, 0, LINEA);
    for (let i = 0; i < 4; i++) k.rett(c, "#d99a17", 10, 16 + i * 7, 46, 1.6);
    k.finestra(c, w - 40, 14, 14, 13, false);
    k.finestra(c, w - 21, 14, 14, 13, false);
  });
  k.faccia("d", x, y, X, Y, 42, (c, w) => {
    k.porta(c, 12, 17, 15, 25, "#c24f38");
    for (let i = 0; i < 3; i++) k.finestra(c, w - 66 + i * 21, 13, 15, 13, true);
  });
  // Tetto a denti di sega
  const n = 3, d = l / n;
  for (let i = 0; i < n; i++) {
    const a = x + i * d, b = a + d;
    k.poli("#aebfd6", [k.p(a, Y, 42), k.p(b, Y, 42), k.p(b, Y, 64)], tono(m, -0.5));
    k.poli("#e07a3f", [k.p(a, Y, 42), k.p(b, Y, 64), k.p(b, y, 64), k.p(a, y, 42)], "#7c3417");
    k.poli("#5b7f97", [k.p(b, Y, 42), k.p(b, y, 42), k.p(b, y, 64), k.p(b, Y, 64)], tono(m, -0.5));
    if (i === n - 1) k.faccia("d", x, y, b, Y, 62, (c, w) => {
      for (let j = 0; j < 5; j++) k.finestra(c, 5 + j * ((w - 6) / 5), 3, (w - 30) / 5, 14, true);
    });
  }
  k.faccia("s", x, y, X, Y, 42, (c, w) => k.insegna(c, "OFFICINA", w / 2 - 33, -6, 66, 14, "#3b4f78"));
  // Ingranaggio
  if (!k.luci) {
    const [a, b] = k.p(x + 0.45, Y, 66), { c } = k;
    c.save();
    c.translate(a, b);
    c.fillStyle = "#ffc53d";
    c.strokeStyle = LINEA;
    c.lineWidth = 1.6;
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = Math.floor(i / 2) % 2 ? 9 : 13, q = (i / 16) * Math.PI * 2;
      c.lineTo(Math.cos(q) * r, Math.sin(q) * r);
    }
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 4.5, 0, 7);
    c.fillStyle = "#fff4dc";
    c.fill();
    c.stroke();
    c.restore();
  }
}

function teatro(k: Penna, x: number, y: number, l: number) {
  const X = x + l, Y = y + l, m = "#c9577c", b = y + l - 0.55;
  ombra(k, x, y, X, Y, 58);
  k.blocco(x, y, X, Y, 0, 6, "#ead3ae");
  k.blocco(x + 0.12, y, X - 0.12, b, 6, 54, m);
  k.faccia("s", x + 0.12, y, X - 0.12, b, 54, (c, w) => {
    k.porta(c, w / 2 - 11, 18, 22, 30, "#6d2450");
    k.finestra(c, 13, 19, 13, 21, false, true);
    k.finestra(c, w - 26, 19, 13, 21, false, true);
  });
  k.faccia("d", x, y, X - 0.12, b, 54, (c, w) => {
    for (let i = 0; i < 4; i++) k.finestra(c, 9 + i * ((w - 10) / 4), 15, 12, 22, true, true);
  });
  // Cupola
  const cx = x + l / 2 - 0.1, cy = y + l / 2 - 0.35;
  k.ovale("#8d3757", cx, cy, 55, 42, 21, LINEA);
  k.poli("#efb03a", [...arco(k.p(cx, cy, 58), 38, 40, Math.PI, Math.PI * 2), ...arco(k.p(cx, cy, 58), 38, 18, 0, Math.PI)], "#8a5a12");
  if (!k.luci) {
    const [a, d] = k.p(cx, cy, 58), { c } = k;
    c.strokeStyle = "#c98720";
    c.lineWidth = 1.6;
    for (const q of [-0.62, -0.2, 0.25, 0.66]) {
      c.beginPath();
      c.moveTo(a, d - 40);
      c.quadraticCurveTo(a + q * 40, d - 28, a + q * 40, d + 18 * Math.sqrt(1 - q * q));
      c.stroke();
    }
    c.fillStyle = "rgba(255,255,255,.35)";
    c.beginPath();
    c.ellipse(a - 16, d - 20, 6, 12, 0.6, 0, 7);
    c.fill();
  }
  bandiera(k, cx, cy, 98, "#e5484d");
  // Colonne e frontone
  for (let i = 0; i < 5; i++) {
    const q = x + 0.32 + (i * (l - 0.64)) / 4;
    k.blocco(q - 0.09, Y - 0.24, q + 0.09, Y - 0.06, 6, 47, "#fff4dc");
  }
  k.blocco(x + 0.08, Y - 0.32, X - 0.08, Y, 47, 54, "#fff4dc");
  k.poli("#fff4dc", [k.p(x + 0.05, Y, 54), k.p(X - 0.05, Y, 54), k.p(x + l / 2, Y, 78)], "#8a6b4a");
  k.poli("#d9c29b", [k.p(X - 0.05, Y, 54), k.p(X - 0.05, Y - 0.35, 54), k.p(x + l / 2, Y - 0.35, 78), k.p(x + l / 2, Y, 78)], "#8a6b4a");
  k.faccia("s", x, y, X, Y, 66, (c, w) => k.insegna(c, "TEATRO", w / 2 - 26, 0, 52, 13, "#8c1d3c", "#ffe08a"));
}

function supermercato(k: Penna, x: number, y: number, l: number) {
  const X = x + l, Y = y + l, m = "#f7f0dd";
  ombra(k, x, y, X, Y, 48);
  k.blocco(x, y, X, Y, 0, 44, m, "#cfd8c5");
  k.blocco(x, y, X, Y, 36, 46, "#4a9d4f", "#cfd8c5");
  k.poli("#b9c7b4", [k.p(x + 0.15, Y - 0.15, 43), k.p(X - 0.15, Y - 0.15, 43), k.p(X - 0.15, y + 0.15, 43), k.p(x + 0.15, y + 0.15, 43)], "#5f7a5c");
  k.faccia("s", x, y, X, Y, 36, (c, w) => {
    k.finestra(c, 6, 11, 28, 20, false);
    k.finestra(c, w - 34, 11, 28, 20, false);
    k.finestra(c, w / 2 - 12, 9, 12, 27, false);
    k.finestra(c, w / 2, 9, 12, 27, false);
    k.tenda(c, 3, 1, w - 6, 6, "#e4572e");
  });
  k.faccia("d", x, y, X, Y, 36, (c, w) => {
    k.finestra(c, 8, 11, 34, 20, true);
    k.finestra(c, 50, 11, 34, 20, true);
    k.tenda(c, 6, 1, w - 10, 6, "#c4451f");
  });
  k.blocco(x + 0.6, y + 0.5, x + 1.4, y + 1.2, 43, 55, "#a9b4bd");
  // Insegna sul tetto
  k.blocco(x + 0.5, Y - 0.5, X - 0.5, Y - 0.35, 43, 68, "#e4572e");
  k.faccia("s", x + 0.5, y, X - 0.5, Y - 0.35, 67, (c, w) => {
    if (k.luci) return;
    c.fillStyle = "#fff7e4";
    c.font = '800 16px "Grandstander Variable", "Trebuchet MS", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("SUPER", w / 2, 13);
  });
  // Cassette di frutta
  for (const [i, col] of ["#f0a030", "#d9483b", "#7fb654"].entries()) {
    const q = x + 0.15 + i * 0.42;
    k.blocco(q, Y + 0.02, q + 0.36, Y + 0.25, 0, 8, "#c98a4f");
    for (const d of [0.1, 0.26]) k.ovale(col, q + d, Y + 0.13, 10, 4, 3.4, tono(col, -0.5));
  }
}

function fontana(k: Penna, x: number, y: number, l: number) {
  const cx = x + l / 2, cy = y + l / 2;
  ombra(k, x + 0.25, y + 0.25, x + l - 0.2, y + l - 0.2, 18);
  const vasca = (z0: number, z1: number, r: number, col: string) => {
    k.poli(col, [...arco(k.p(cx, cy, z1), r, r / 2, 0, Math.PI), ...arco(k.p(cx, cy, z0), r, r / 2, Math.PI, 0)], LINEA);
    k.ovale(tono(col, 0.3), cx, cy, z1, r, r / 2, LINEA);
    k.ovale("#62bfd8", cx, cy, z1, r - 5, (r - 5) / 2, "#3685a0");
  };
  vasca(0, 11, 42, "#d8bd96");
  k.poli("#c9ab82", [k.p(cx - 0.1, cy + 0.1, 10), k.p(cx + 0.1, cy - 0.1, 10), k.p(cx + 0.08, cy - 0.08, 32), k.p(cx - 0.08, cy + 0.08, 32)], LINEA);
  vasca(28, 34, 18, "#d8bd96");
}

function serra(k: Penna, x: number, y: number, l: number) {
  const X = x + l, Y = y + l;
  ombra(k, x, y, X, Y, 36);
  k.blocco(x, y, X, Y, 0, 7, "#b5784e");
  k.blocco(x, y, X, Y, 7, 30, "#a5dccf", "#c9efe2");
  for (const q of ["s", "d"] as const) k.faccia(q, x, y, X, Y, 30, (c, w) => {
    for (let i = 0; i < 4; i++) {
      if (!k.luci) {
        c.fillStyle = ["#5fa24a", "#76b852", "#4c8a3d", "#8bc45c"][i]!;
        c.beginPath();
        c.arc(9 + i * 14, 20, 7, 0, 7);
        c.fill();
      } else k.finestra(c, 3 + i * ((w - 4) / 4), 3, 12, 19, false);
    }
    if (k.luci) return;
    c.strokeStyle = "#fffaf0";
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i <= 4; i++) {
      c.moveTo((i * w) / 4, 0);
      c.lineTo((i * w) / 4, 23);
    }
    c.stroke();
  });
  k.falde(x, y, X, Y, 30, 17, "#d3f3ea", "#b9e6da", "x", 0.08);
}

// ───────────────────────── Casa mia, cinque livelli

export function casaMia(k: Penna, x: number, y: number, livello: number) {
  if (livello === 0) {
    // Gabbietta con la porta aperta: si vede attraverso le sbarre.
    const a = x + 0.75, b = y + 0.75, A = a + 1.35, B = b + 1.35, h = 46;
    ombra(k, a, b, A, B, 30);
    k.blocco(a, b, A, B, 0, 6, "#d98a3d", "#f3d49a");
    k.ovale("#8fb7e0", a + 0.6, b + 0.6, 9, 20, 10, "#3f628a");
    k.ovale("#dbe8ff", a + 0.55, b + 0.55, 12, 12, 6);
    if (!k.luci) {
      const { c } = k;
      c.strokeStyle = "#8a6a3a";
      c.lineWidth = 2.4;
      c.lineCap = "round";
      const sbarra = (px: number, py: number, z = h) => {
        c.moveTo(...k.p(px, py, 6));
        c.lineTo(...k.p(px, py, z));
      };
      c.beginPath();
      for (let i = 0; i <= 5; i++) {
        const q = i / 5;
        sbarra(a + (A - a) * q, b);
        sbarra(a, b + (B - b) * q);
        sbarra(A, b + (B - b) * q);
        if (i !== 2 && i !== 3) sbarra(a + (A - a) * q, B);
      }
      c.stroke();
      c.lineWidth = 3;
      c.beginPath();
      for (const z of [h]) {
        c.moveTo(...k.p(a, b, z)); c.lineTo(...k.p(A, b, z)); c.lineTo(...k.p(A, B, z)); c.lineTo(...k.p(a, B, z)); c.closePath();
      }
      const cima = k.p((a + A) / 2, (b + B) / 2, h + 26);
      for (const [px, py] of [[a, b], [A, b], [A, B], [a, B]] as const) {
        c.moveTo(...k.p(px, py, h));
        const [qx, qy] = k.p(px, py, h + 18);
        c.quadraticCurveTo(qx, qy, ...cima);
      }
      c.stroke();
      // Porta spalancata
      c.lineWidth = 2.4;
      c.beginPath();
      const px = a + (A - a) * 0.4;
      for (const d of [0, 0.24, 0.48]) {
        c.moveTo(...k.p(px - d * 0.35, B + d, 6));
        c.lineTo(...k.p(px - d * 0.35, B + d, h - 8));
      }
      c.moveTo(...k.p(px, B, 6)); c.lineTo(...k.p(px - 0.17, B + 0.48, 6));
      c.moveTo(...k.p(px, B, h - 8)); c.lineTo(...k.p(px - 0.17, B + 0.48, h - 8));
      c.stroke();
      c.beginPath();
      c.arc(cima[0], cima[1] - 6, 5, 0, 7);
      c.stroke();
    }
    return;
  }
  if (livello === 1) {
    const a = x + 0.7, b = y + 0.7, A = a + 1.5, B = b + 1.5;
    ombra(k, a, b, A, B, 34);
    k.blocco(a, b, A, B, 0, 27, "#d98a4a");
    k.faccia("s", a, b, A, B, 27, (c, w) => {
      if (k.luci) return;
      c.strokeStyle = "#a9632c";
      c.lineWidth = 1.2;
      for (const v of [9, 18]) {
        c.beginPath();
        c.moveTo(0, v);
        c.lineTo(w, v);
        c.stroke();
      }
      k.rett(c, "#4a2b3d", w / 2 - 10, 5, 20, 22, [10, 10, 0, 0] as unknown as number);
    });
    k.falde(a, b, A, B, 27, 22, "#d1451d", "#d98a4a", "y");
    k.faccia("s", a, b, A, B, 34, (c, w) => k.insegna(c, "MIA", w / 2 - 11, 0, 22, 9, "#fff4dc", "#8f2b0e"));
    return;
  }
  if (livello === 2) {
    const a = x + 0.35, b = y + 0.35, A = a + 2.1, B = b + 2.1, m = "#c79a62";
    ombra(k, a, b, A, B, 48);
    const { c } = k;
    c.save();
    const [ox, oy] = k.p(a + 1, B, 0);
    c.translate(ox, oy);
    c.transform(1, 0, 0.09, 1, 0, 0); // pende, con convinzione
    c.translate(-ox, -oy);
    k.blocco(a, b, A, B, 0, 38, m);
    k.faccia("s", a, b, A, B, 38, (q, w) => {
      if (!k.luci) {
        q.strokeStyle = "#8f6636";
        q.lineWidth = 1.3;
        for (let i = 1; i < 6; i++) {
          q.beginPath();
          q.moveTo((i * w) / 6 + (i % 2) * 2, 0);
          q.lineTo((i * w) / 6 - (i % 2) * 2, 38);
          q.stroke();
        }
      }
      k.porta(q, 11, 11, 18, 27, "#7a4a2c");
      k.finestra(q, w - 26, 11, 15, 13, false);
    });
    k.faccia("d", a, b, A, B, 38, (q, w) => {
      k.finestra(q, w / 2 - 9, 11, 17, 13, true);
      k.rett(q, "#e2b252", 6, 24, 24, 4, 1, "#8f6636");
    });
    k.falde(a, b, A, B, 38, 26, "#6e9b4d", m, "x");
    k.blocco(a + 1.4, b + 0.4, a + 1.7, b + 0.7, 48, 78, "#8a95a5");
    c.restore();
    return;
  }
  const grande = livello === 4;
  const a = x + 0.1, b = y + 0.1, A = a + 2.6, B = b + 2.3, m = "#fff0d2", h = grande ? 50 : 42;
  ombra(k, a, b, A, B, h + 6);
  k.blocco(a, b, A, B, 0, 5, "#b98a6a");
  k.blocco(a, b, A, B, 5, h, m);
  k.faccia("s", a, b, A, B, h, (c, w) => {
    k.porta(c, w / 2 - 9, h - 32, 18, 27, "#17766f");
    k.finestra(c, 8, 12, 15, 16, false);
    k.finestra(c, w - 24, 12, 15, 16, false);
    if (!k.luci) for (const q of [8, w - 24]) {
      k.rett(c, "#b5654a", q - 1, 30, 17, 4, 1);
      for (let i = 0; i < 4; i++) k.rett(c, i % 2 ? "#e5484d" : "#ffc53d", q + i * 4, 26, 4, 4, 2);
    }
  });
  k.faccia("d", a, b, A, B, h, (c, w) => {
    k.finestra(c, 13, 12, 16, 16, true);
    k.finestra(c, w - 30, 12, 16, 16, true);
  });
  k.falde(a, b, A, B, h, 31, "#d1451d", m, "x");
  k.blocco(a + 0.5, b + 0.45, a + 0.85, b + 0.8, h + 6, h + 44, "#b5654a");
  if (grande) {
    // Abbaino e giardino
    const q = a + 1.05, r = B - 0.85;
    k.blocco(q, r, q + 0.75, B - 0.1, h, h + 18, m);
    k.faccia("s", q, r, q + 0.75, B - 0.1, h + 18, (c) => k.finestra(c, 6, 3, 12, 12, false));
    k.falde(q, r, q + 0.75, B - 0.1, h + 18, 13, "#d1451d", m, "y", 0.09);
    for (let i = 0; i < 6; i++) {
      const u = a + 0.05 + i * 0.44;
      if (i === 3 || i === 2) continue;
      k.ovale("#5fa24a", u, B + 0.32, 4, 8, 6, "#2f5d2a");
      k.ovale(["#ffc53d", "#e5484d", "#f08a9b"][i % 3]!, u, B + 0.32, 9, 4, 3.6, LINEA);
    }
    k.blocco(A + 0.16, B + 0.1, A + 0.24, B + 0.18, 0, 20, "#8a5a3c");
    k.blocco(A + 0.02, B + 0.02, A + 0.38, B + 0.26, 20, 31, "#5b83d6");
  }
}

const TINTE_CASETTE: [string, string][] = [["#f6d9a8", "#4f86a8"], ["#e9a08a", "#7d4a68"], ["#bcd9c3", "#d1693d"], ["#f1c96b", "#8d4f3f"], ["#c8c3e6", "#4e7f77"]];
function casetta(k: Penna, x: number, y: number, l: number, v: number) {
  const [m, t] = TINTE_CASETTE[v % 5]!;
  const X = x + l, Y = y + l, h = 27 + (v % 3) * 5;
  ombra(k, x, y, X, Y, h + 6);
  k.blocco(x, y, X, Y, 0, h, m);
  k.faccia("s", x, y, X, Y, h, (c, w) => {
    k.porta(c, v % 2 ? 8 : w - 21, h - 20, 12, 20, tono(t, -0.15));
    k.finestra(c, v % 2 ? w - 22 : 9, 8, 13, 11, false);
  });
  k.faccia("d", x, y, X, Y, h, (c, w) => {
    k.finestra(c, 10, 8, 12, 11, true);
    k.finestra(c, w - 22, 8, 12, 11, true);
  });
  k.falde(x, y, X, Y, h, 19, t, m, v % 2 ? "x" : "y", 0.12);
  if (v % 2 === 0) k.blocco(x + 1.15, y + 0.4, x + 1.35, y + 0.6, h + 3, h + 25, "#b5654a");
}

// ───────────────────────── Verde e arredi

function albero(k: Penna, x: number, y: number, l: number, v: number) {
  if (k.luci) return;
  const { c } = k, [a, b] = k.p(x + l / 2, y + l / 2);
  c.beginPath();
  c.ellipse(a + 13, b + 3, 22, 9, 0.12, 0, 7);
  c.fillStyle = "rgba(45, 26, 60, 0.2)";
  c.fill();
  k.poli("#8a5a3c", [[a - 3.5, b + 1], [a + 3.5, b + 1], [a + 2.5, b - 20], [a - 2.5, b - 20]], LINEA);
  const chioma = (px: number, py: number, r: number, col: string) => {
    c.beginPath();
    c.arc(px, py, r, 0, 7);
    c.fillStyle = col;
    c.fill();
  };
  if (v === 1) {
    for (const [z, w] of [[13, 20], [28, 16.5], [43, 12]] as const) {
      k.poli("#2f7d5b", [[a - w, b - z], [a + w, b - z], [a, b - z - 27]], "#1b4d3a", 1.6);
      k.poli("#256549", [[a + 2, b - z], [a + w, b - z], [a, b - z - 27]]);
    }
    return;
  }
  const [s, m, h, l0] = v === 2 ? ["#c96a83", "#eb94a5", "#f9bcc4", "#7e2f4a"] : ["#3f8a4a", "#62ad54", "#8dcb68", "#24592f"];
  const palle = [[-11, -30, 13], [11, -30, 13], [0, -43, 14.5], [0, -28, 13]] as const;
  for (const [dx, dy, r] of palle) chioma(a + dx, b + dy, r + 1.7, l0);
  for (const [dx, dy, r] of palle) chioma(a + dx, b + dy, r, s);
  for (const [dx, dy, r] of palle) chioma(a + dx - 2.5, b + dy - 2.5, r * 0.82, m);
  chioma(a - 6, b - 47, 6, h);
  chioma(a - 14, b - 34, 4, h);
}

function arredo(k: Penna, e: Edificio) {
  const { x, y, lato: l, tipo } = e;
  switch (tipo) {
    case "cespuglio":
      for (const [dx, dy, r] of [[0.15, 0.5, 9], [0.55, 0.3, 10], [0.5, 0.62, 9]] as const) {
        k.ovale("#24592f", x + dx, y + dy, 6, r + 1.6, r);
        k.ovale("#5fa24a", x + dx, y + dy, 7, r, r * 0.86);
        k.ovale("#8dcb68", x + dx - 0.05, y + dy, 11, r * 0.45, r * 0.35);
      }
      break;
    case "panchina":
      k.blocco(x + 0.05, y + 0.15, x + l, y + 0.45, 6, 9, "#c98a4f");
      k.blocco(x + 0.05, y + 0.1, x + l, y + 0.17, 9, 19, "#b87a45");
      break;
    case "lampione":
      if (!k.luci) {
        k.ovale("rgba(45, 26, 60, 0.25)", x + 0.25, y + 0.15, 0, 7, 3);
        k.blocco(x + 0.07, y + 0.07, x + 0.13, y + 0.13, 0, 42, "#4a4458");
        k.piramide(x - 0.02, y - 0.02, x + 0.22, y + 0.22, 52, 7, "#4a4458", 0.03);
      }
      if (k.luci) {
        const [a, b] = k.p(x + 0.1, y + 0.1, 46);
        k.c.fillStyle = "#fff0b0";
        k.c.fillRect(a - 5, b - 6, 10, 11);
      } else k.blocco(x, y, x + 0.2, y + 0.2, 41, 52, "#fff1bd");
      break;
    default:
  }
}

export function disegnaEdificio(ctx: Ctx, e: Edificio, strato: Strato = "base", casa = 0): void {
  const k = new Penna(ctx, strato === "luci");
  const { x, y, lato } = e;
  ctx.save();
  ctx.lineJoin = "round";
  switch (e.tipo) {
    case "scuola": scuola(k, x, y, lato); break;
    case "ristorante": ristorante(k, x, y, lato); break;
    case "officina": officina(k, x, y, lato); break;
    case "teatro": teatro(k, x, y, lato); break;
    case "supermercato": supermercato(k, x, y, lato); break;
    case "fontana": fontana(k, x, y, lato); break;
    case "serra": serra(k, x, y, lato); break;
    case "casa": casaMia(k, x, y, casa); break;
    case "casetta": casetta(k, x, y, lato, e.v); break;
    case "albero": albero(k, x, y, lato, e.v); break;
    default: arredo(k, e);
  }
  ctx.restore();
}

/** Ingombro sullo schermo rispetto a iso(x, y): serve a ritagliare la texture. */
export function ingombro(e: Edificio): { x: number; y: number; w: number; h: number } {
  const alto = { albero: 78, casetta: 74, lampione: 64, panchina: 26, cespuglio: 26, fontana: 48, serra: 56 }[e.tipo as string] ?? 134;
  const mezzo = (e.lato + 0.5) * 32 + 8;
  const ombra = e.lato > 1.5 ? 44 : 24;
  return { x: -mezzo, y: -alto, w: mezzo * 2 + ombra, h: alto + (e.lato + 0.6) * 32 + 12 };
}
