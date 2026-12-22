/** Particelle del cielo: funzioni pure del tempo, usate sia in città sia nei video. */
import type { Cielo } from "../data/speciali";

export interface Granello {
  x: number;
  y: number;
  r: number;
  /** Rotazione, in radianti. */
  a: number;
  forma: "cerchio" | "goccia" | "carta" | "scia";
  colore: string;
  alfa: number;
}
const CASO = Array.from({ length: 160 }, (_, i) => {
  const f = (k: number) => {
    const v = Math.sin((i + 1) * k) * 43758.5453;
    return v - Math.floor(v);
  };
  return [f(12.9898), f(78.233), f(37.719), f(94.673)] as const;
});
const CARTE = ["#e4572e", "#ffc53d", "#17766b", "#f28ab2", "#5a8fd8", "#fff4dc"];
const FOGLIE = ["#d9762b", "#e9a53b", "#a4552a", "#8a9a3a"];
const giro = (v: number) => v - Math.floor(v);

/** Granelli per un riquadro w×h. "k" ingrandisce tutto. */
export function granelli(tipo: Cielo | undefined, t: number, w: number, h: number, k = 1, notte = 1): Granello[] {
  const n = Math.round(Math.min(150, Math.max(50, (w * h) / (6500 * k * k))));
  const fai = (quanti: number, f: (c: (typeof CASO)[number], i: number) => Granello) => CASO.slice(0, Math.min(quanti, CASO.length)).map(f);
  switch (tipo) {
    case "neve": return fai(n, ([a, b, c, d]) => ({
      x: giro(a + Math.sin(t * 0.6 + d * 6) * 0.02 + t * 0.012) * w, y: giro(b + t * (0.06 + c * 0.07)) * (h + 20) - 10, r: (1.6 + c * 2.8) * k, a: 0, forma: "cerchio", colore: "#ffffff", alfa: 0.95 }));
    case "pioggia": return fai(n, ([a, b, c]) => ({
      x: giro(a - t * 0.22) * (w + 60) - 30, y: giro(b + t * (1 + c * 0.5)) * (h + 60) - 30, r: (9 + c * 9) * k, a: 0.24, forma: "goccia", colore: "#dff1ff", alfa: 0.6 }));
    case "coriandoli": return fai(Math.round(n * 0.7), ([a, b, c, d], i) => ({
      x: giro(a + Math.sin(t + d * 6) * 0.02) * w, y: giro(b + t * (0.07 + c * 0.08)) * (h + 20) - 10, r: (3.5 + c * 2.5) * k, a: t * (2 + d * 3) + d * 6, forma: "carta", colore: CARTE[i % CARTE.length]!, alfa: 1 }));
    case "foglie": return fai(Math.round(n * 0.45), ([a, b, c, d], i) => ({
      x: giro(a + t * (0.2 + c * 0.2)) * (w + 40) - 20, y: giro(b + t * 0.05 + Math.sin(t * 1.4 + d * 6) * 0.04) * h, r: (4 + c * 4) * k, a: t * (3 + d * 4), forma: "carta", colore: FOGLIE[i % FOGLIE.length]!, alfa: 0.95 }));
    case "stelle": return notte <= 0 ? [] : fai(7, ([a, b, c, d], i) => {
      const q = giro(t * 0.13 + i / 7 + d * 0.1), va = q * 3;
      return { x: (a * 1.2 - va * 0.35) * w + w * 0.2, y: (b * 0.45 - 0.1 + va * 0.3) * h, r: (26 + c * 26) * k, a: Math.PI * 0.75, forma: "scia" as const, colore: "#fff3b8", alfa: va < 1 ? Math.sin(va * Math.PI) * notte : 0 };
    });
    default: return [];
  }
}

/** Una bandierina ogni tanto lungo la corda, da a a b. */
export function festone(a: readonly [number, number], b: readonly [number, number], t: number): { corda: [number, number][]; bandiere: { x: number; y: number; colore: string; a: number }[] } {
  const N = 14, punto = (k: number): [number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * 14];
  return {
    corda: Array.from({ length: N + 1 }, (_, i) => punto(i / N)),
    bandiere: Array.from({ length: N - 1 }, (_, i) => {
      const [x, y] = punto((i + 1) / N);
      return { x, y, colore: CARTE[i % 5]!, a: Math.sin(t * 2.4 + i) * 0.16 };
    }),
  };
}
