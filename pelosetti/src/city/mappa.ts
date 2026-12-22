/** La mappa: 4×4 isolati da 5×5 caselle separati da strade larghe una casella. Solo logica, niente grafica. */
import type { LuogoId } from "../sim/tipi";

export const ISOLATI = 4;
export const PASSO = 6;
/** Caselle per lato: le strade stanno a 0, 6, 12, 18, 24. */
export const LATO = ISOLATI * PASSO + 1;

export type TipoIsolato = LuogoId | "case" | "parco" | "bosco";

/** Riga per riga. "case" ospita i compagni. */
const PIANTA: TipoIsolato[][] = [
  ["case", "teatro", "scuola", "bosco"],
  ["ristorante", "case", "piazza", "supermercato"],
  ["officina", "parco", "casa", "case"],
  ["case", "orto", "campo", "case"],
];

export interface Isolato {
  tipo: TipoIsolato;
  /** Prima casella dell'isolato. */
  x: number;
  y: number;
}

export interface Edificio {
  id: string;
  tipo: TipoIsolato | "casetta" | "albero" | "cespuglio" | "fontana" | "serra" | "panchina" | "lampione" | "siepe";
  /** Angolo e lato della base quadrata, in caselle. */
  x: number;
  y: number;
  lato: number;
  /** Variante grafica. */
  v: number;
  luogo?: LuogoId;
  solido: boolean;
}

export const ISOLATI_MAPPA: Isolato[] = PIANTA.flatMap((r, by) => r.map((tipo, bx) => ({ tipo, x: bx * PASSO + 1, y: by * PASSO + 1 })));
export const isolatoDi = (l: LuogoId): Isolato => ISOLATI_MAPPA.find((i) => i.tipo === l)!;

export type Punto = [x: number, y: number];

function costruisci(): { edifici: Edificio[]; porte: Punto[] } {
  const e: Edificio[] = [];
  /** Davanti a ogni casetta dei compagni: è lì che cominciano e finiscono la giornata. */
  const porte: Punto[] = [];
  let n = 0;
  const metti = (tipo: Edificio["tipo"], x: number, y: number, lato: number, v = 0, extra: Partial<Edificio> = {}) =>
    e.push({ id: `e${n++}`, tipo, x, y, lato, v, solido: true, ...extra });
  const albero = (x: number, y: number, v: number) => metti("albero", x + 0.2, y + 0.2, 0.6, v);
  for (const { tipo, x, y } of ISOLATI_MAPPA) {
    switch (tipo) {
      case "case":
        for (const [dx, dy] of [[0.1, 0.1], [2.9, 0.1], [0.1, 2.9]] as const) {
          metti("casetta", x + dx, y + dy, 1.75, n % 5);
        }
        porte.push([x + 1.5, y + 2.4], [x + 4, y + 2.4], [x + 2.4, y + 4.4]);
        albero(x + 3, y + 3.4, 1);
        albero(x + 4, y + 3.9, 0);
        break;
      case "parco":
        for (const [dx, dy, v] of [[0, 0, 0], [1.2, 0, 1], [3.9, 0.1, 2], [0, 1.4, 2], [0.1, 3.9, 0], [2.6, 0, 0], [4, 1.5, 1]] as const) albero(x + dx, y + dy, v);
        metti("panchina", x + 3.7, y + 3.7, 0.7, 0);
        metti("cespuglio", x + 0.1, y + 2.8, 0.7, 0);
        break;
      case "bosco":
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i * 3 + j * 5) % 4 !== 1) albero(x + i + ((j * 7) % 3) * 0.08, y + j + ((i * 5) % 3) * 0.08, (i + j * 2) % 3);
        break;
      case "piazza":
        metti("fontana", x + 1.6, y + 1.6, 1.8, 0, { luogo: "piazza" });
        for (const [dx, dy] of [[0, 0], [4, 0], [0, 4]] as const) albero(x + dx, y + dy, 1);
        metti("panchina", x + 2.1, y + 0.1, 0.7, 0);
        metti("panchina", x + 0.1, y + 2.1, 0.7, 1);
        break;
      case "campo":
        break;
      case "orto":
        metti("serra", x + 0.1, y + 0.1, 1.9, 0, { luogo: "orto" });
        albero(x + 4, y, 2);
        break;
      case "casa":
        metti("casa", x + 0.6, y + 0.6, 2.8, 0, { luogo: "casa" });
        albero(x, y + 4, 0);
        albero(x + 4, y, 2);
        break;
      default:
        metti(tipo, x + 0.3, y + 0.3, 3.4, 0, { luogo: tipo });
        if (tipo === "scuola" || tipo === "teatro") albero(x + 4, y, 1);
        if (tipo === "ristorante" || tipo === "scuola") metti("cespuglio", x, y + 4, 0.7, 1);
    }
  }
  // Lampioni agli incroci, sul marciapiede.
  for (let i = 1; i < ISOLATI; i++) for (let j = 1; j < ISOLATI; j++) metti("lampione", i * PASSO - 0.42, j * PASSO - 0.42, 0.2, 0, { solido: false });
  return { edifici: e, porte };
}

export const { edifici: EDIFICI, porte: PORTE } = costruisci();

/** Le casette dei compagni, nello stesso ordine delle porte. */
export const CASETTE = EDIFICI.filter((e) => e.tipo === "casetta");

const strada = (x: number, y: number) => x % PASSO === 0 || y % PASSO === 0;

/** Caselle percorribili: le strade e i davanti dei luoghi. */
export const LIBERA: boolean[] = Array.from({ length: LATO * LATO }, (_, k) => {
  const x = k % LATO, y = Math.floor(k / LATO);
  if (strada(x, y)) return true;
  // Il pelosetto cammina al centro della casella: serve un po' di margine dagli edifici.
  const cx = x + 0.5, cy = y + 0.5, g = 0.3;
  const iso = ISOLATI_MAPPA.find((i) => x >= i.x && x < i.x + 5 && y >= i.y && y < i.y + 5)!;
  if (iso.tipo === "bosco") return false;
  if (iso.tipo === "orto" && x < iso.x + 4 && y < iso.y + 4) return false;
  if (iso.tipo === "parco" && x > iso.x && y > iso.y && x < iso.x + 4 && y < iso.y + 4) return false;
  return !EDIFICI.some((e) => e.solido && cx > e.x - g && cx < e.x + e.lato + g && cy > e.y - g && cy < e.y + e.lato + g);
});
export const libera = (x: number, y: number) => x >= 0 && y >= 0 && x < LATO && y < LATO && LIBERA[y * LATO + x]!;

/** Posti davanti a un luogo: il primo è del protagonista, il secondo di chi è con lui. */
export function posti(l: LuogoId): Punto[] {
  const { x, y } = isolatoDi(l);
  if (l === "campo") return [[x + 2.4, y + 2.6], [x + 3.5, y + 2.2], [x + 1.4, y + 3.6], [x + 3.6, y + 3.7], [x + 1.3, y + 1.4], [x + 3.4, y + 0.9], [x + 0.6, y + 2.5], [x + 2.4, y + 4.4], [x + 4.4, y + 1.6], [x + 0.7, y + 4.3]];
  if (l === "piazza") return [[x + 4.1, y + 3.4], [x + 3.4, y + 4.3], [x + 1.5, y + 4.4], [x + 4.4, y + 1.6], [x + 4.4, y + 4.5], [x + 3.6, y + 0.7], [x + 2.4, y + 4.3], [x + 0.7, y + 3.4], [x + 4.4, y + 2.5], [x + 1.4, y + 0.8]];
  return [[x + 2.9, y + 4.4], [x + 4.2, y + 3.4], [x + 1.6, y + 4.5], [x + 4.5, y + 2.2], [x + 4.4, y + 4.5], [x + 4.5, y + 1.3], [x + 2.2, y + 4.7], [x + 4.7, y + 2.8], [x + 3.6, y + 4.7], [x + 4.7, y + 3.9]];
}

const casella = (p: Punto): Punto => [Math.floor(p[0]), Math.floor(p[1])];

/** La casella raggiungibile più vicina a un punto toccato. */
export function vicinoA(p: Punto): Punto {
  if (!raggiunte) {
    raggiunte = [[0, 0]];
    const viste = new Set(["0,0"]);
    for (const [x, y] of raggiunte) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const k = `${x + dx},${y + dy}`;
      if (libera(x + dx, y + dy) && !viste.has(k)) {
        viste.add(k);
        raggiunte.push([x + dx, y + dy]);
      }
    }
  }
  let m = raggiunte[0]!, d = Infinity;
  for (const c of raggiunte) {
    const q = Math.hypot(c[0] + 0.5 - p[0], c[1] + 0.5 - p[1]);
    if (q < d) [m, d] = [c, q];
  }
  // Dentro una casella libera si va proprio dove si è toccato.
  return d < 0.72 && libera(Math.floor(p[0]), Math.floor(p[1])) ? p : [m[0] + 0.5, m[1] + 0.5];
}
let raggiunte: Punto[] | null = null;

/** Percorso più breve sulle caselle libere, dal punto a al punto b. */
export function percorso(a: Punto, b: Punto): Punto[] {
  const [ax, ay] = casella(a), [bx, by] = casella(b);
  const da = new Int32Array(LATO * LATO).fill(-1);
  const coda = [ay * LATO + ax];
  const arrivo = by * LATO + bx;
  da[coda[0]!] = coda[0]!;
  for (let i = 0; i < coda.length && da[arrivo] === -1; i++) {
    const k = coda[i]!, x = k % LATO, y = Math.floor(k / LATO);
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const n = (y + dy) * LATO + x + dx;
      if (libera(x + dx, y + dy) && da[n] === -1) {
        da[n] = k;
        coda.push(n);
      }
    }
  }
  if (da[arrivo] === -1) return [a, b];
  const celle: number[] = [];
  for (let k = arrivo; ; k = da[k]!) {
    celle.unshift(k);
    if (da[k] === k) break;
  }
  const punti = celle.map((k): Punto => [(k % LATO) + 0.5, Math.floor(k / LATO) + 0.5]);
  // Gli estremi sono i punti veri; in mezzo si toglie ciò che è in linea retta.
  punti[0] = a;
  if (punti.length > 1) punti[punti.length - 1] = b;
  else punti.push(b);
  return punti.filter((p, i) => {
    const u = punti[i - 1], v = punti[i + 1];
    if (!u || !v || i === 1 || i === punti.length - 2) return true;
    return !((u[0] === p[0] && p[0] === v[0]) || (u[1] === p[1] && p[1] === v[1]));
  });
}

export function lunghezza(p: Punto[]): number {
  let l = 0;
  for (let i = 1; i < p.length; i++) l += Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]);
  return l;
}

/** Punto a distanza d lungo il percorso, con la direzione. */
export function lungo(p: Punto[], d: number): { x: number; y: number; dx: number; dy: number } {
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!, b = p[i]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l || i === p.length - 1) {
      const k = l ? Math.min(1, d / l) : 1;
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dx: (b[0] - a[0]) / (l || 1), dy: (b[1] - a[1]) / (l || 1) };
    }
    d -= l;
  }
  const u = p[p.length - 1]!;
  return { x: u[0], y: u[1], dx: 0, dy: 1 };
}

/** Coordinate isometriche: una casella è larga 64 e alta 32. */
export const TX = 32;
export const TY = 16;
export const iso = (x: number, y: number): Punto => [(x - y) * TX, (x + y) * TY];
export const daIso = (sx: number, sy: number): Punto => [(sx / TX + sy / TY) / 2, (sy / TY - sx / TX) / 2];
