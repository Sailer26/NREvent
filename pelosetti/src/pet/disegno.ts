/**
 * Il disegno del pelosetto. Un solo codice per città, casa, ritratti e video.
 * Origine tra i piedi, y verso l'alto negativa. Un adulto è alto circa 100 unità.
 */
import { rng } from "../sim/rng";
import type { Espressione } from "../sim/tipi";
import { luminanza, mescolaColori, tono, type DNA } from "./dna";
import { disegnaVestito } from "./vestiti";

export type Ctx = CanvasRenderingContext2D;

export interface Posa {
  /** Fase del passo, 0-1. Assente = fermo. */
  passo?: number;
  salto?: number;
  /** Rotazione in radianti attorno ai piedi. */
  inclina?: number;
  /** Rotazione attorno al centro del corpo: capriole e cadute. */
  gira?: number;
  /** 1 = normale, meno di 1 = schiacciato. */
  schiaccia?: number;
  /** Angolo delle braccia: 0 giù, 1 orizzontale, 2 in alto. */
  braccia?: [sinistro: number, destro: number];
  /** 0 aperti, 1 chiusi. */
  palpebre?: number;
  /** 0 chiusa, 1 spalancata. */
  parla?: number;
  guarda?: [number, number];
  /** Respiro, orecchie e coda. In secondi. */
  t?: number;
}

export interface OpzioniDisegno {
  espressione?: Espressione;
  fase?: number;
  posa?: Posa;
  indossa?: readonly string[];
  /** Specchiato: guarda a sinistra. */
  specchio?: boolean;
  /** Visto di spalle, mentre si allontana. */
  spalle?: boolean;
  ombra?: boolean;
}

export const TAGLIA = [0.64, 0.77, 0.9, 1] as const;

export interface Misure {
  W: number;
  H: number;
  gambe: number;
  /** Centro del corpo. */
  cy: number;
  /** Quota della faccia. */
  fy: number;
  occhio: number;
  bordo: (a: number) => [number, number];
  /** Punto sul contorno a una certa quota -1 (sotto) … 1 (sopra). */
  lato: (v: number) => number;
  cima: number;
}

const PROFILI: Record<DNA["forma"], { w: number; h: number; n: number; p: (v: number) => number }> = {
  palla: { w: 36, h: 66, n: 2.1, p: () => 1 },
  pera: { w: 36, h: 74, n: 2.2, p: (v) => 1 - 0.2 * v },
  uovo: { w: 33, h: 78, n: 2.15, p: (v) => 1 - 0.1 * v },
  panino: { w: 44, h: 58, n: 2.5, p: (v) => 1 - 0.05 * v },
  fagiolo: { w: 32, h: 80, n: 2.5, p: (v) => 1 + 0.12 * v * v - 0.06 },
  campana: { w: 38, h: 74, n: 2.9, p: (v) => 1 - 0.24 * v - 0.05 * v * v },
  botte: { w: 33, h: 76, n: 3.1, p: (v) => 1.02 - 0.06 * v * v },
};

export function misure(d: DNA, fase = 3): Misure {
  const f = PROFILI[d.forma];
  const allunga = [0.88, 0.95, 1, 1.05][fase]!;
  const W = f.w * d.larghezza * [1.06, 1.02, 1, 1][fase]!;
  const H = f.h * d.altezza * allunga;
  const gambe = [5, 7, 9, 11][fase]!;
  const cy = -gambe - H / 2;
  const pot = (x: number) => Math.sign(x) * Math.abs(x) ** (2 / f.n);
  const bordo = (a: number): [number, number] => {
    const v = pot(Math.sin(a));
    return [W * pot(Math.cos(a)) * f.p(v), cy - (H / 2) * v];
  };
  const lato = (v: number) => W * (1 - Math.abs(v) ** f.n) ** (1 / f.n) * f.p(v);
  const fy = cy - H * (d.occhi.numero === 3 ? 0.04 : 0.13);
  return { W, H, gambe, cy, fy, occhio: 8.6 * d.occhi.misura * [1.3, 1.16, 1.06, 1][fase]!, bordo, lato, cima: cy - H / 2 };
}

interface Tinte {
  base: string;
  chiaro: string;
  scuro: string;
  linea: string;
  due: string;
  dueScuro: string;
  det: string;
  detChiaro: string;
}
const tinte = (d: DNA): Tinte => {
  const [a, b, c] = d.colori;
  return { base: a, chiaro: tono(a, 0.3), scuro: tono(a, -0.2), linea: tono(a, -0.52), due: b, dueScuro: tono(b, -0.14), det: c, detChiaro: tono(c, 0.25) };
};

/** Contorno a ciuffi: ogni tratto diventa una ciocca che punta in fuori e un po' in basso. */
function pelliccia(ctx: Ctx, punti: [number, number][], centro: [number, number], lung: number, cade = 0.35) {
  const n = punti.length;
  ctx.beginPath();
  ctx.moveTo(...punti[0]!);
  for (let i = 0; i < n; i++) {
    const a = punti[i]!, b = punti[(i + 1) % n]!;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    let nx = mx - centro[0], ny = my - centro[1];
    const l = Math.hypot(nx, ny) || 1;
    nx /= l;
    ny /= l;
    const k = lung * (0.75 + 0.5 * Math.abs(Math.sin(i * 2.4)));
    const tx = b[0] * 0.55 + mx * 0.45 + nx * k, ty = b[1] * 0.55 + my * 0.45 + ny * k + k * cade;
    ctx.quadraticCurveTo(a[0] + nx * k * 0.75, a[1] + ny * k * 0.75, tx, ty);
    ctx.quadraticCurveTo(b[0] + nx * k * 0.12, b[1] + ny * k * 0.12, b[0], b[1]);
  }
  ctx.closePath();
}

const contorno = (m: Misure, n: number): [number, number][] =>
  Array.from({ length: n }, (_, i) => m.bordo(Math.PI / 2 - (i / n) * Math.PI * 2));

const riempiELinea = (ctx: Ctx, colore: string, linea: string, w = 1.8) => {
  ctx.fillStyle = colore;
  ctx.fill();
  ctx.strokeStyle = linea;
  ctx.lineWidth = w;
  ctx.stroke();
};

const ovale = (ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) => {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
};

// ───────────────────────── Coda

function coda(ctx: Ctx, d: DNA, m: Misure, c: Tinte, t: number) {
  const x = m.lato(-0.5) * 0.86, y = m.cy + m.H * 0.24;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 3.2) * 0.13);
  ctx.lineCap = "round";
  const tubo = (w: number, disegna: () => void) => {
    for (const [col, l] of [[c.linea, w + 3.2], [c.base, w]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = l;
      ctx.beginPath();
      disegna();
      ctx.stroke();
    }
  };
  const palla = (px: number, py: number, r: number, col: string, lung = 3.5) => {
    pelliccia(ctx, Array.from({ length: 11 }, (_, i) => [px + r * Math.cos((i / 11) * 6.283), py + r * Math.sin((i / 11) * 6.283)] as [number, number]), [px, py], lung, 0.1);
    riempiELinea(ctx, col, c.linea);
  };
  switch (d.coda) {
    case "pompon":
      palla(9, -3, 9, c.due);
      break;
    case "lunga":
      tubo(6, () => { ctx.moveTo(-4, 0); ctx.bezierCurveTo(18, 6, 26, -6, 20, -26); });
      palla(20, -29, 5.5, c.due, 3);
      break;
    case "volpe":
      ctx.beginPath();
      ctx.moveTo(-6, 5);
      ctx.bezierCurveTo(20, 12, 38, -6, 30, -36);
      ctx.bezierCurveTo(22, -22, 8, -20, -4, -10);
      ctx.closePath();
      riempiELinea(ctx, c.base, c.linea);
      ctx.beginPath();
      ctx.moveTo(33.3, -14);
      ctx.quadraticCurveTo(34, -26, 30, -36);
      ctx.quadraticCurveTo(24, -26, 17, -22);
      ctx.quadraticCurveTo(26, -21, 26, -15);
      ctx.quadraticCurveTo(30, -18, 33.3, -14);
      ctx.fillStyle = c.due;
      ctx.fill();
      break;
    case "ricciola":
      tubo(6.5, () => { ctx.moveTo(-4, 2); ctx.bezierCurveTo(14, 8, 30, -4, 22, -16); ctx.bezierCurveTo(16, -24, 6, -15, 13, -9); });
      break;
    case "fiamma":
      ctx.beginPath();
      ctx.moveTo(-5, 6);
      ctx.quadraticCurveTo(14, 12, 25, 1);
      ctx.quadraticCurveTo(21, 0, 19, -3);
      ctx.quadraticCurveTo(29, -8, 30, -21);
      ctx.quadraticCurveTo(23, -17, 18, -18);
      ctx.quadraticCurveTo(20, -26, 15, -34);
      ctx.quadraticCurveTo(8, -18, -5, -12);
      ctx.closePath();
      riempiELinea(ctx, c.det, c.linea);
      ctx.beginPath();
      ctx.moveTo(-2, 2);
      ctx.quadraticCurveTo(14, 2, 15, -20);
      ctx.quadraticCurveTo(8, -9, -2, -8);
      ctx.fillStyle = c.detChiaro;
      ctx.fill();
      break;
    case "pala":
      tubo(5, () => { ctx.moveTo(-4, 1); ctx.quadraticCurveTo(12, 4, 17, -5); });
      ovale(ctx, 23, -15, 9, 13.5, 0.45);
      riempiELinea(ctx, c.det, c.linea);
      ctx.strokeStyle = c.detChiaro;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(19, -8); ctx.lineTo(27, -23);
      ctx.moveTo(17, -15); ctx.lineTo(26, -11);
      ctx.stroke();
      break;
    case "doppia":
      tubo(5, () => { ctx.moveTo(-4, 2); ctx.quadraticCurveTo(18, 8, 26, -4); });
      tubo(5, () => { ctx.moveTo(-4, -4); ctx.quadraticCurveTo(12, -8, 17, -25); });
      palla(27, -6, 4.5, c.det, 2.5);
      palla(17, -28, 4.5, c.det, 2.5);
      break;
  }
  ctx.restore();
}

// ───────────────────────── Orecchie (disegnate a destra e specchiate)

/** Quanto le orecchie seguono l'umore: 1 dritte, -1 basse. */
const ORECCHIE_UMORE: Record<Espressione, number> = {
  neutro: 0, felice: 0.5, triste: -1, arrabbiato: -0.6, spaventato: 0.9, imbarazzato: -0.7, orgoglioso: 0.7, assonnato: -0.8,
};

function orecchie(ctx: Ctx, d: DNA, m: Misure, c: Tinte, e: Espressione, scala: number, t: number, spalle: boolean) {
  const dietro = d.orecchie === "pendenti";
  const v = dietro ? 0.62 : d.orecchie === "ventaglio" ? 0.5 : 0.7;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(s, 1);
    ctx.translate(m.lato(v) * 0.88, m.cy - (m.H / 2) * v + 1);
    const scatto = Math.max(0, Math.sin(t * 1.7 + s) - 0.94) * 4;
    ctx.rotate(-ORECCHIE_UMORE[e] * 0.26 + scatto);
    ctx.scale(scala, scala);
    const dentro = spalle ? c.scuro : c.due;
    switch (d.orecchie) {
      case "tonde":
        ovale(ctx, 5, -8, 12, 12.5);
        riempiELinea(ctx, c.base, c.linea);
        ovale(ctx, 5.5, -7, 6.8, 7.2);
        ctx.fillStyle = dentro;
        ctx.fill();
        break;
      case "punta":
        ctx.beginPath();
        ctx.moveTo(-13, 0);
        ctx.quadraticCurveTo(-4, -16, 11, -29);
        ctx.quadraticCurveTo(15, -12, 9, 7);
        ctx.closePath();
        riempiELinea(ctx, c.base, c.linea);
        ctx.beginPath();
        ctx.moveTo(-5, -2);
        ctx.quadraticCurveTo(1, -13, 9, -21);
        ctx.quadraticCurveTo(11, -9, 6, 2);
        ctx.fillStyle = dentro;
        ctx.fill();
        break;
      case "lunghe":
        ctx.rotate(0.22);
        ovale(ctx, 0, -20, 8.2, 25);
        riempiELinea(ctx, c.base, c.linea);
        ovale(ctx, 0.5, -20, 4, 18);
        ctx.fillStyle = dentro;
        ctx.fill();
        break;
      case "pendenti":
        ctx.beginPath();
        ctx.moveTo(-10, -7);
        ctx.bezierCurveTo(12, -17, 21, 2, 17, 25);
        ctx.bezierCurveTo(14, 36, 3, 33, 2, 23);
        ctx.bezierCurveTo(2, 11, 0, 7, -7, 5);
        ctx.closePath();
        riempiELinea(ctx, c.det, c.linea);
        ctx.strokeStyle = c.detChiaro;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(6, -4);
        ctx.quadraticCurveTo(13, 6, 11, 22);
        ctx.stroke();
        break;
      case "ventaglio":
        ctx.beginPath();
        ctx.moveTo(-6, 9);
        ctx.quadraticCurveTo(16, 14, 24, 3);
        ctx.quadraticCurveTo(20, -1, 27, -9);
        ctx.quadraticCurveTo(20, -11, 21, -21);
        ctx.quadraticCurveTo(5, -21, -6, -9);
        ctx.closePath();
        riempiELinea(ctx, c.base, c.linea);
        ctx.beginPath();
        ctx.moveTo(0, 5);
        ctx.quadraticCurveTo(12, 8, 18, 2);
        ctx.quadraticCurveTo(14, -2, 20, -8);
        ctx.quadraticCurveTo(14, -9, 15, -15);
        ctx.quadraticCurveTo(5, -14, 0, -6);
        ctx.fillStyle = dentro;
        ctx.fill();
        break;
      case "foglia":
        ctx.rotate(0.5);
        ctx.beginPath();
        ctx.moveTo(-3, 4);
        ctx.bezierCurveTo(-18, -14, -8, -30, 3, -36);
        ctx.bezierCurveTo(14, -26, 18, -10, 6, 4);
        ctx.closePath();
        riempiELinea(ctx, c.det, c.linea);
        ctx.strokeStyle = c.detChiaro;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(1, 0); ctx.lineTo(3, -28);
        ctx.moveTo(2, -10); ctx.lineTo(-5, -17);
        ctx.moveTo(2, -10); ctx.lineTo(9, -18);
        ctx.stroke();
        break;
      case "ciuffi":
        ctx.beginPath();
        ctx.moveTo(-10, 2);
        ctx.quadraticCurveTo(-6, -16, 2, -21);
        ctx.quadraticCurveTo(4, -29, 14, -35);
        ctx.quadraticCurveTo(12, -26, 13, -23);
        ctx.quadraticCurveTo(19, -26, 24, -25);
        ctx.quadraticCurveTo(15, -14, 9, 7);
        ctx.closePath();
        riempiELinea(ctx, c.base, c.linea);
        ctx.beginPath();
        ctx.moveTo(2, -21);
        ctx.quadraticCurveTo(4, -29, 14, -35);
        ctx.quadraticCurveTo(12, -26, 13, -23);
        ctx.quadraticCurveTo(19, -26, 24, -25);
        ctx.quadraticCurveTo(17, -17, 14, -11);
        ctx.quadraticCurveTo(9, -18, 2, -21);
        ctx.fillStyle = c.due;
        ctx.fill();
        break;
      case "cornetto":
        ctx.beginPath();
        ctx.moveTo(-9, 4);
        ctx.bezierCurveTo(-10, -13, 4, -22, 21, -20);
        ctx.bezierCurveTo(28, -18, 26, -10, 19, -11);
        ctx.bezierCurveTo(12, -11, 9, -3, 8, 7);
        ctx.closePath();
        riempiELinea(ctx, c.base, c.linea);
        ovale(ctx, 19.5, -15.2, 5.2, 4.4, 0.2);
        ctx.fillStyle = dentro;
        ctx.fill();
        break;
    }
    ctx.restore();
  }
}

// ───────────────────────── Dettagli sulla testa

function testa(ctx: Ctx, d: DNA, m: Misure, c: Tinte, scala: number, t: number, coperta: boolean) {
  // Sotto un cappello resta solo quello che spunta di lato.
  if (coperta) return;
  ctx.save();
  ctx.translate(0, m.cima + 2);
  ctx.scale(scala, scala);
  const b = Math.sin(t * 2.6) * 0.06;
  const linea = c.linea;
  switch (d.testa) {
    case "ciuffo":
      ctx.rotate(b);
      ctx.beginPath();
      ctx.moveTo(-12, 5);
      ctx.quadraticCurveTo(-15, -9, -21, -13);
      ctx.quadraticCurveTo(-9, -15, -5, -9);
      ctx.quadraticCurveTo(-4, -20, 4, -26);
      ctx.quadraticCurveTo(5, -15, 6, -10);
      ctx.quadraticCurveTo(12, -17, 20, -16);
      ctx.quadraticCurveTo(13, -6, 12, 5);
      ctx.closePath();
      riempiELinea(ctx, c.det, linea);
      break;
    case "cresta":
      ctx.beginPath();
      ctx.moveTo(-20, 9);
      for (const [x, y] of [[-16, -7], [-8, -16], [1, -20], [10, -15], [17, -6]] as const) {
        ctx.quadraticCurveTo(x - 6, y + 3, x, y);
        ctx.quadraticCurveTo(x + 1, y + 6, x + 4.5, y + 7);
      }
      ctx.quadraticCurveTo(17, 4, 20, 9);
      ctx.quadraticCurveTo(14, 6, 11, 9.5);
      ctx.quadraticCurveTo(6, 5.5, 2, 10.5);
      ctx.quadraticCurveTo(-3, 5.5, -8, 9.5);
      ctx.quadraticCurveTo(-13, 6, -20, 9);
      ctx.closePath();
      riempiELinea(ctx, c.det, linea);
      break;
    case "corna":
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.scale(s, 1);
        ctx.beginPath();
        ctx.moveTo(5, 4);
        ctx.quadraticCurveTo(6, -12, 18, -20);
        ctx.quadraticCurveTo(19, -8, 15, 6);
        ctx.closePath();
        riempiELinea(ctx, tono(c.due, 0.25), linea);
        ctx.strokeStyle = c.det;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(7.5, -5); ctx.lineTo(15.5, -2);
        ctx.moveTo(10.5, -11); ctx.lineTo(17, -9);
        ctx.stroke();
        ctx.restore();
      }
      break;
    case "antenne":
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.scale(s, 1);
        ctx.rotate(b * s * 1.6);
        ctx.strokeStyle = linea;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(5, 3);
        ctx.quadraticCurveTo(5, -14, 13, -22);
        ctx.stroke();
        ovale(ctx, 14, -24, 5, 5);
        riempiELinea(ctx, c.det, linea);
        ovale(ctx, 12.6, -25.6, 1.5, 1.5);
        ctx.fillStyle = c.detChiaro;
        ctx.fill();
        ctx.restore();
      }
      break;
    case "germoglio":
      ctx.rotate(b);
      ctx.strokeStyle = "#3f6b35";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.quadraticCurveTo(-2, -6, 0, -13);
      ctx.stroke();
      for (const [s, k] of [[-1, 1], [1, 0.8]] as const) {
        ctx.save();
        ctx.translate(0, -13);
        ctx.scale(s * k, k);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(5, -14, 21, -11);
        ctx.quadraticCurveTo(17, 3, 0, 0);
        riempiELinea(ctx, "#7fb654", "#3f6b35", 1.6);
        ctx.restore();
      }
      break;
    case "ricciolo":
      ctx.rotate(b);
      ctx.lineCap = "round";
      for (const [col, w] of [[linea, 8.6], [c.det, 5.4]] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(-2, 5);
        ctx.bezierCurveTo(-8, -14, 6, -27, 15, -18);
        ctx.bezierCurveTo(20, -10, 9, -4, 7, -12);
        ctx.stroke();
      }
      break;
    case "ponpon":
      for (const [x, y, r] of [[0, -8, 11]] as const) {
        pelliccia(ctx, Array.from({ length: 12 }, (_, i) => [x + r * Math.cos((i / 12) * 6.283), y + r * Math.sin((i / 12) * 6.283)] as [number, number]), [x, y], 3.6, 0);
        riempiELinea(ctx, c.due, linea);
        ovale(ctx, x - 3, y - 4, 3.6, 2.8, -0.5);
        ctx.fillStyle = tono(c.due, 0.5);
        ctx.fill();
      }
      break;
    case "frangia":
      ctx.beginPath();
      ctx.moveTo(-m.lato(0.72) / scala, 10);
      ctx.quadraticCurveTo(-20, -9, 0, -8);
      ctx.quadraticCurveTo(20, -9, m.lato(0.72) / scala, 10);
      ctx.quadraticCurveTo(19, 9, 16, 17);
      ctx.quadraticCurveTo(10, 11, 8, 8);
      ctx.quadraticCurveTo(6, 15, 0, 19);
      ctx.quadraticCurveTo(-4, 13, -5, 8);
      ctx.quadraticCurveTo(-9, 14, -15, 16);
      ctx.quadraticCurveTo(-17, 10, -m.lato(0.72) / scala, 10);
      ctx.closePath();
      riempiELinea(ctx, c.det, linea, 1.5);
      break;
  }
  ctx.restore();
}

// ───────────────────────── Motivo del pelo

function motivo(ctx: Ctx, d: DNA, m: Misure, c: Tinte, spalle: boolean) {
  const r = rng("motivo", d.seme);
  const pancia = () => {
    const rx = m.W * 0.6, ry = m.H * 0.27, y = m.cy + m.H * 0.29;
    pelliccia(ctx, Array.from({ length: 14 }, (_, i) => [rx * Math.cos((i / 14) * 6.283), y + ry * Math.sin((i / 14) * 6.283)] as [number, number]), [0, y], 3, 0.2);
    ctx.fill();
  };
  switch (d.motivo) {
    case "tinta":
      if (!spalle) {
        ctx.fillStyle = mescolaColori(c.base, c.due, 0.62);
        pancia();
      }
      break;
    case "macchie": {
      ctx.fillStyle = c.due;
      const posti: [number, number][] = [[-0.72, 0.62], [0.78, 0.34], [-0.82, -0.32], [0.62, -0.6], [0.36, 0.86], [-0.2, -0.78], [0.05, -0.36]];
      for (const [x, v] of posti) {
        const k = 5 + r() * 5;
        ovale(ctx, x * m.W + (r() - 0.5) * 6, m.cy - (v * m.H) / 2, k * 1.15, k * (0.8 + r() * 0.35), r() * 2);
        ctx.fill();
      }
      break;
    }
    case "strisce":
      ctx.fillStyle = c.det;
      for (const s of [-1, 1]) for (const v of [0.12, -0.22, -0.56]) {
        const y = m.cy - (v * m.H) / 2, x = m.lato(v) + 6;
        ctx.beginPath();
        ctx.moveTo(s * x, y - 6);
        ctx.quadraticCurveTo(s * (x - 13), y - 3, s * (x - 24), y + 3);
        ctx.quadraticCurveTo(s * (x - 12), y + 5, s * x, y + 4);
        ctx.fill();
      }
      if (!spalle) {
        ctx.fillStyle = mescolaColori(c.base, c.due, 0.8);
        ovale(ctx, 0, m.cy + m.H * 0.3, m.W * 0.42, m.H * 0.24);
        ctx.fill();
      } else for (const v of [0.4, 0, -0.4]) {
        ovale(ctx, 0, m.cy - (v * m.H) / 2, m.W * 0.5, 3.2);
        ctx.fill();
      }
      break;
    case "maschera":
      if (!spalle) {
        ctx.fillStyle = c.due;
        const g = Math.min(m.W * 0.8, m.occhio * 2.9 + 6);
        for (const s of [-1, 1]) {
          ovale(ctx, s * g * 0.42, m.fy + 1, g * 0.6, m.occhio * 1.75, s * 0.18);
          ctx.fill();
        }
        ovale(ctx, 0, m.fy + m.occhio * 1.7, g * 0.55, m.occhio * 1.15);
        ctx.fill();
        pancia();
      } else {
        ctx.fillStyle = c.scuro;
        ovale(ctx, 0, m.cy, m.W * 0.3, m.H * 0.36);
        ctx.fill();
      }
      break;
    case "duetoni": {
      const y = m.cy + m.H * 0.13;
      ctx.fillStyle = c.due;
      ctx.beginPath();
      ctx.moveTo(-m.W * 1.5, y - 4);
      const n = 9;
      for (let i = 0; i < n; i++) {
        const x = -m.W * 1.5 + ((i + 1) / n) * m.W * 3;
        ctx.quadraticCurveTo(x - m.W * 0.3, y - 5, x - m.W * 0.12, y + 4.5);
        ctx.quadraticCurveTo(x - m.W * 0.08, y - 1, x, y - 3);
      }
      ctx.lineTo(m.W * 1.5, 10);
      ctx.lineTo(-m.W * 1.5, 10);
      ctx.fill();
      break;
    }
  }
}

// ───────────────────────── Faccia

function faccia(ctx: Ctx, d: DNA, m: Misure, c: Tinte, e: Espressione, p: Posa) {
  const n = d.occhi.numero;
  const R = m.occhio * (n === 1 ? 1.55 : n === 3 ? 0.88 : 1);
  const dx = Math.min(m.lato(0.3) - R * 1.05, R * 1.42 * d.occhi.distanza);
  const centri: [number, number, number][] =
    n === 1 ? [[0, m.fy - 1, R]] : n === 2 ? [[-dx, m.fy, R], [dx, m.fy, R]] : [[-dx, m.fy + 2, R], [dx, m.fy + 2, R], [0, m.fy - R * 1.45, R * 0.8]];
  const occhioY = m.fy;
  const pelle = d.motivo === "maschera" ? c.due : c.base;
  const palpebra = mescolaColori(pelle, c.linea, 0.22);
  const tratto = mescolaColori(c.linea, "#2a1624", 0.55);
  let guarda = p.guarda ?? [0, 0];
  if (e === "imbarazzato" && !p.guarda) guarda = [0.6, 0.45];
  const chiusi = p.palpebre ?? 0;

  // Guance
  const rosso = e === "imbarazzato" ? 0.75 : e === "felice" || e === "orgoglioso" ? 0.42 : 0.2;
  ctx.fillStyle = `rgba(236, 84, 92, ${luminanza(pelle) < 0.16 ? rosso * 0.75 : rosso})`;
  const gx = Math.min(m.lato(0.1) - 6.5, (n === 1 ? R * 1.1 : dx + R * 0.72));
  for (const s of [-1, 1]) {
    ovale(ctx, s * gx, occhioY + m.occhio * 1.22, 5.4, 3.4);
    ctx.fill();
  }

  for (const [i, [x, y, r]] of centri.entries()) {
    const lato = n === 1 || i === 2 ? 0 : i === 0 ? -1 : 1;
    if (e === "orgoglioso" || chiusi > 0.85) {
      ctx.strokeStyle = tratto;
      ctx.lineWidth = 2.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (e === "orgoglioso" || e === "felice") ctx.arc(x, y + r * 0.42, r * 0.78, Math.PI * 1.13, Math.PI * 1.87);
      else ctx.arc(x, y - r * 0.35, r * 0.78, Math.PI * 0.13, Math.PI * 0.87);
      ctx.stroke();
      continue;
    }
    const k = e === "spaventato" ? 1.16 : 1;
    ovale(ctx, x, y, r * k, r * 1.08 * k);
    ctx.fillStyle = "#fffdf8";
    ctx.fill();
    ctx.save();
    ctx.clip();
    const iride = r * (e === "spaventato" ? 0.44 : 0.76);
    const ix = x + guarda[0] * r * 0.3 - lato * r * 0.08, iy = y + guarda[1] * r * 0.3 + r * 0.04;
    ovale(ctx, ix, iy, iride, iride * 1.05);
    ctx.fillStyle = d.occhi.colore;
    ctx.fill();
    ovale(ctx, ix, iy + iride * 0.42, iride * 0.62, iride * 0.42);
    ctx.fillStyle = tono(d.occhi.colore, 0.3);
    ctx.fill();
    ovale(ctx, ix, iy, iride * 0.55, iride * 0.6);
    ctx.fillStyle = "#1c1018";
    ctx.fill();
    ctx.fillStyle = "#fff";
    ovale(ctx, ix - iride * 0.32, iy - iride * 0.4, iride * 0.3, iride * 0.32);
    ctx.fill();
    ovale(ctx, ix + iride * 0.36, iy + iride * 0.32, iride * 0.14, iride * 0.14);
    ctx.fill();
    // Palpebre
    ctx.fillStyle = palpebra;
    const copri = (alto: number, pende: number) => {
      ctx.beginPath();
      ctx.moveTo(x - r * 1.5, y - r * 1.6);
      ctx.lineTo(x + r * 1.5, y - r * 1.6);
      ctx.lineTo(x + r * 1.5, y - r * 1.1 + r * 2.2 * (alto + pende));
      ctx.lineTo(x - r * 1.5, y - r * 1.1 + r * 2.2 * (alto - pende));
      ctx.fill();
    };
    if (e === "arrabbiato") copri(0.3, lato ? -lato * 0.2 : 0);
    else if (e === "triste") copri(0.2, lato * 0.18);
    else if (e === "assonnato") copri(0.52, 0);
    else if (e === "imbarazzato") copri(0.12, 0);
    if (chiusi > 0) copri(chiusi, 0);
    if (e === "felice") {
      ovale(ctx, x, y + r * 1.62, r * 1.3, r * 0.9);
      ctx.fill();
    }
    ctx.restore();
    ovale(ctx, x, y, r * k, r * 1.08 * k);
    ctx.strokeStyle = tratto;
    ctx.lineWidth = 1.7;
    ctx.stroke();
  }

  // Sopracciglia
  const su = Math.max(...centri.map(([, y, r]) => occhioY - y + r * 1.1));
  ctx.strokeStyle = tratto;
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  const ciglia: Partial<Record<Espressione, [interno: number, esterno: number]>> = {
    arrabbiato: [3.4, -3], triste: [-3.6, 2.4], spaventato: [-5, -1.5], orgoglioso: [-3, -4], imbarazzato: [-3.4, 0],
  };
  const g = ciglia[e];
  if (g) {
    for (const s of n === 1 ? [0] : [-1, 1]) {
      const bx = s * dx, by = occhioY - (n === 3 ? m.occhio * 1.1 : su) - 3.4;
      ctx.beginPath();
      if (s === 0) {
        ctx.moveTo(-R * 0.6, by + g[1]);
        ctx.quadraticCurveTo(0, by + g[0], R * 0.6, by + g[1]);
      } else {
        ctx.moveTo(bx - s * R * 0.62, by + g[0]);
        ctx.quadraticCurveTo(bx, by + (g[0] + g[1]) / 2 - 1.2, bx + s * R * 0.62, by + g[1]);
      }
      ctx.stroke();
    }
  }

  // Naso
  const ny = occhioY + m.occhio * (n === 1 ? 1.95 : 1.12);
  ctx.beginPath();
  ctx.moveTo(-3.6, ny - 1.6);
  ctx.quadraticCurveTo(0, ny - 3.6, 3.6, ny - 1.6);
  ctx.quadraticCurveTo(2.6, ny + 2.4, 0, ny + 2.8);
  ctx.quadraticCurveTo(-2.6, ny + 2.4, -3.6, ny - 1.6);
  ctx.fillStyle = tratto;
  ctx.fill();

  bocca(ctx, d, e, ny + 6, tratto, p.parla ?? 0);

  if (e === "triste") {
    const [x, y, r] = centri[0]!;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y + r * 0.8);
    ctx.quadraticCurveTo(x - r * 1.25, y + r * 1.8, x - r * 0.6, y + r * 1.95);
    ctx.quadraticCurveTo(x, y + r * 1.8, x - r * 0.6, y + r * 0.8);
    ctx.fillStyle = "#8fd3f2";
    ctx.fill();
    ctx.strokeStyle = "#3f86ad";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  if (e === "spaventato" || e === "imbarazzato") {
    const x = m.lato(0.62) * 0.8, y = m.cy - m.H * 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.quadraticCurveTo(x + 5, y + 2, x, y + 3);
    ctx.quadraticCurveTo(x - 5, y + 2, x, y - 6);
    ctx.fillStyle = "#a8dcf5";
    ctx.fill();
    ctx.strokeStyle = "#3f86ad";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function bocca(ctx: Ctx, d: DNA, e: Espressione, y: number, tratto: string, parla: number) {
  const largo = { sorriso: 7.5, dentino: 7, gatto: 7, piccola: 4.2, larga: 11.5, zanne: 8.5 }[d.bocca];
  ctx.strokeStyle = tratto;
  ctx.lineWidth = 2.3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const denti = (apertura: number) => {
    ctx.fillStyle = "#fffdf4";
    if (d.bocca === "dentino") {
      ctx.beginPath();
      ctx.rect(-2.8, y + 0.4, 5.2, 4.4);
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.stroke();
    } else if (d.bocca === "zanne") {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * largo * 0.62 - 2, y + apertura);
        ctx.lineTo(s * largo * 0.62 + 2, y + apertura);
        ctx.lineTo(s * largo * 0.62, y + apertura - 5);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
    ctx.lineWidth = 2.3;
  };
  const aperta = (w: number, h: number) => {
    ctx.beginPath();
    ctx.moveTo(-w, y);
    ctx.quadraticCurveTo(0, y + 2, w, y);
    ctx.quadraticCurveTo(w * 0.85, y + h, 0, y + h);
    ctx.quadraticCurveTo(-w * 0.85, y + h, -w, y);
    ctx.closePath();
    ctx.fillStyle = "#5e1f33";
    ctx.fill();
    ctx.save();
    ctx.clip();
    ovale(ctx, 0, y + h, w * 0.6, h * 0.45);
    ctx.fillStyle = "#ef7d86";
    ctx.fill();
    ctx.restore();
    ctx.stroke();
  };
  if (parla > 0.15 && e !== "spaventato") {
    aperta(largo * 0.72, 3 + parla * 7);
    if (d.bocca === "dentino") denti(3);
    return;
  }
  switch (e) {
    case "felice":
      aperta(largo, d.bocca === "piccola" ? 6.5 : 8.5);
      denti(d.bocca === "zanne" ? 7.5 : 4);
      break;
    case "orgoglioso":
      ctx.beginPath();
      ctx.moveTo(-largo * 0.8, y + 0.5);
      ctx.quadraticCurveTo(largo * 0.3, y + 6, largo, y - 1.5);
      ctx.stroke();
      break;
    case "triste":
      ctx.beginPath();
      ctx.moveTo(-largo * 0.7, y + 4);
      ctx.quadraticCurveTo(0, y - 2.5, largo * 0.7, y + 4);
      ctx.stroke();
      break;
    case "arrabbiato":
      ctx.beginPath();
      ctx.moveTo(-largo * 0.85, y + 4);
      ctx.lineTo(-largo * 0.35, y + 1);
      ctx.lineTo(largo * 0.1, y + 3.4);
      ctx.lineTo(largo * 0.5, y + 0.8);
      ctx.lineTo(largo * 0.85, y + 4);
      ctx.stroke();
      break;
    case "spaventato":
      ovale(ctx, 0, y + 3.5, largo * 0.5, 4.6);
      ctx.fillStyle = "#5e1f33";
      ctx.fill();
      ctx.stroke();
      break;
    case "imbarazzato":
      ctx.beginPath();
      ctx.moveTo(-largo * 0.6, y + 2);
      ctx.quadraticCurveTo(-largo * 0.3, y - 0.5, 0, y + 2);
      ctx.quadraticCurveTo(largo * 0.3, y + 4.5, largo * 0.6, y + 2);
      ctx.stroke();
      break;
    case "assonnato":
      ovale(ctx, 1, y + 2.6, 2.6, 2.3);
      ctx.fillStyle = "#5e1f33";
      ctx.fill();
      ctx.stroke();
      break;
    default:
      ctx.beginPath();
      if (d.bocca === "gatto") {
        ctx.moveTo(-largo, y);
        ctx.quadraticCurveTo(-largo * 0.5, y + 5, 0, y);
        ctx.quadraticCurveTo(largo * 0.5, y + 5, largo, y);
      } else {
        ctx.moveTo(-largo, y);
        ctx.quadraticCurveTo(0, y + (d.bocca === "larga" ? 7 : 4.6), largo, y);
      }
      ctx.stroke();
      if (d.bocca === "dentino") {
        y += 1.6;
        denti(3);
      } else if (d.bocca === "zanne") denti(3.2);
  }
}

// ───────────────────────── Tutto insieme

const ARTO = 7.4;

export function disegnaPelosetto(ctx: Ctx, d: DNA, o: OpzioniDisegno = {}): void {
  const fase = o.fase ?? 3;
  const m = misure(d, fase);
  const c = tinte(d);
  const e = o.espressione ?? "neutro";
  const p = o.posa ?? {};
  const t = p.t ?? 0;
  const k = TAGLIA[fase]!;
  const spalle = !!o.spalle;
  const indossa = o.indossa ?? [];
  const lung = 2.6 + d.pelo * 4.6;

  ctx.save();
  ctx.scale(o.specchio ? -k : k, k);
  ctx.lineJoin = "round";
  if (o.ombra) {
    const q = Math.max(0.45, 1 - (p.salto ?? 0) / 90);
    ovale(ctx, 0, 0, m.W * 1.05 * q, 7 * q);
    ctx.fillStyle = "rgba(45, 22, 52, 0.24)";
    ctx.fill();
  }
  ctx.translate(0, -(p.salto ?? 0));
  if (p.inclina) ctx.rotate(p.inclina);
  if (p.gira) {
    ctx.translate(0, m.cy);
    ctx.rotate(p.gira);
    ctx.translate(0, -m.cy);
  }
  const respiro = 1 + Math.sin(t * 2.4) * 0.012;
  const sq = (p.schiaccia ?? 1) * respiro;
  ctx.scale(1 / Math.sqrt(sq), sq);

  const passo = p.passo === undefined ? null : p.passo * Math.PI * 2;
  const ondeggia = passo === null ? 0 : Math.sin(passo) * 0.05;
  const rimbalzo = passo === null ? 0 : Math.abs(Math.cos(passo)) * 2.6;

  const vesti = (strato: "dietro" | "corpo" | "sopra") => {
    for (const id of indossa) disegnaVestito(ctx, id, strato, { m, d, e, t, spalle });
  };

  // Piedi
  const piede = (s: number) => {
    const f = passo === null ? 0 : Math.sin(passo + (s > 0 ? 0 : Math.PI));
    const alza = Math.max(0, f) * 5;
    ctx.save();
    ctx.translate(s * m.W * 0.46, -alza);
    ctx.fillStyle = c.scuro;
    ctx.strokeStyle = c.linea;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-ARTO * 0.8, -m.gambe - 6);
    ctx.lineTo(-ARTO * 0.9, -4);
    ctx.quadraticCurveTo(-ARTO * 1.25, 0.5, -2, 1);
    ctx.quadraticCurveTo(ARTO * 1.35, 1.6, ARTO * 1.25, -3);
    ctx.quadraticCurveTo(ARTO * 0.95, -6, ARTO * 0.8, -m.gambe - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!spalle) {
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(1, 0.2); ctx.lineTo(1.6, -2.6);
      ctx.moveTo(5, 0); ctx.lineTo(5.2, -2.6);
      ctx.stroke();
    }
    ctx.restore();
  };
  piede(-1);
  piede(1);

  ctx.translate(0, -rimbalzo);
  ctx.rotate(ondeggia);

  const braccia = p.braccia ?? (passo === null ? [0.15, 0.15] : [0.25 + Math.sin(passo) * 0.35, 0.25 - Math.sin(passo) * 0.35]);
  const braccio = (s: number) => {
    const v = -0.12;
    const a = braccia[s < 0 ? 0 : 1];
    ctx.save();
    ctx.translate(s * m.lato(v) * 0.93, m.cy - (v * m.H) / 2);
    ctx.scale(s, 1);
    ctx.rotate(-(a * Math.PI) / 2 - 0.12);
    ctx.beginPath();
    ctx.moveTo(-5.5, -4);
    ctx.quadraticCurveTo(6.5, -5, 8, 9);
    ctx.quadraticCurveTo(9, 21, 1.5, 22);
    ctx.quadraticCurveTo(-7, 22, -6.5, 10);
    ctx.closePath();
    riempiELinea(ctx, c.scuro, c.linea);
    ctx.restore();
  };

  if (!spalle) {
    vesti("dietro");
    coda(ctx, d, m, c, t);
  }
  const scalaOrecchie = [0.86, 0.95, 1, 1.06][fase]!;
  orecchie(ctx, d, m, c, e, scalaOrecchie, t, spalle);
  for (const s of [-1, 1]) if (braccia[s < 0 ? 0 : 1] < 0.8) braccio(s);

  // Corpo
  pelliccia(ctx, contorno(m, 30), [0, m.cy], lung);
  ctx.fillStyle = c.base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  motivo(ctx, d, m, c, spalle);
  // Ciocche disegnate sul pelo
  const r = rng("ciocche", d.seme);
  ctx.strokeStyle = c.scuro;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const v = r() * 1.5 - 0.85, x = (0.55 + r() * 0.35) * m.lato(v) * (i % 2 ? 1 : -1), y = m.cy - (v * m.H) / 2, q = 2.5 + d.pelo * 2.5;
    ctx.beginPath();
    ctx.moveTo(x - q, y);
    ctx.quadraticCurveTo(x - q * 0.4, y + q, x, y + q * 1.2);
    ctx.quadraticCurveTo(x + q * 0.4, y + q, x + q, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Ombra morbida in basso e luce in alto a sinistra
  ctx.fillStyle = "rgba(66, 22, 60, 0.13)";
  ctx.beginPath();
  ctx.rect(-m.W * 2, m.cima - 20, m.W * 4, m.H + 60);
  ctx.ellipse(-m.W * 0.16, m.cy - m.H * 0.1, m.W * 1.08, m.H * 0.56, 0, 0, Math.PI * 2, true);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 252, 235, 0.2)";
  ovale(ctx, -m.W * 0.36, m.cima + m.H * 0.17, m.W * 0.36, m.H * 0.09, -0.35);
  ctx.fill();
  ctx.restore();
  pelliccia(ctx, contorno(m, 30), [0, m.cy], lung);
  ctx.strokeStyle = c.linea;
  ctx.lineWidth = 2;
  ctx.stroke();

  vesti("corpo");
  if (spalle) {
    coda(ctx, d, m, c, t);
    vesti("dietro");
  } else {
    faccia(ctx, d, m, c, e, p);
  }
  const cappello = indossa.some((x) => ["cappellino", "cuffia", "paglia", "corona"].includes(x));
  testa(ctx, d, m, c, scalaOrecchie, t, cappello);
  for (const s of [-1, 1]) if (braccia[s < 0 ? 0 : 1] >= 0.8) braccio(s);
  vesti("sopra");
  ctx.restore();
}
