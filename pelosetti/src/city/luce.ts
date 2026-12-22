import { hexRgb } from "../pet/dna";

/** Colori del giorno: da 0 (mattina presto) a 1 (notte). */
export const ORE: [number, string][] = [[0, "#ffe9cf"], [0.18, "#ffffff"], [0.52, "#ffffff"], [0.7, "#ffd9a8"], [0.82, "#e79f9c"], [0.92, "#8f88bd"], [1, "#6d70ad"]];
export const MARE: [number, string][] = [[0, "#8fd0cf"], [0.18, "#6cc3c9"], [0.6, "#6cc3c9"], [0.78, "#e59a80"], [0.9, "#5b5a91"], [1, "#2f3566"]];

export function sfuma(tab: [number, string][], v: number): number {
  let i = 1;
  while (i < tab.length - 1 && v > tab[i]![0]) i++;
  const [a, x] = tab[i - 1]!, [b, y] = tab[i]!;
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  const p = hexRgb(x), q = hexRgb(y);
  return (Math.round(p[0] + (q[0] - p[0]) * k) << 16) | (Math.round(p[1] + (q[1] - p[1]) * k) << 8) | Math.round(p[2] + (q[2] - p[2]) * k);
}
export const esa = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
