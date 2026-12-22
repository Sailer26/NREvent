/** Generatore casuale con seme. Ogni uso ha la sua "etichetta": l'ordine delle chiamate altrove non conta. */
export interface Rng {
  (): number;
}

export function hash(...parti: (string | number)[]): number {
  let h = 2166136261;
  const s = parti.join("|");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

export function rng(...parti: (string | number)[]): Rng {
  let a = hash(...parti);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const intero = (r: Rng, min: number, max: number) => min + Math.floor(r() * (max - min + 1));
export const tra = (r: Rng, min: number, max: number) => min + r() * (max - min);
export const scegli = <T>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length)]!;
export const prob = (r: Rng, percento: number) => r() * 100 < percento;
export const limita = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function mescola<T>(r: Rng, a: readonly T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j]!, b[i]!];
  }
  return b;
}

export function scegliPesato<T>(r: Rng, a: readonly T[], peso: (x: T) => number): T {
  const pesi = a.map((x) => Math.max(0, peso(x)));
  const tot = pesi.reduce((x, y) => x + y, 0);
  if (tot <= 0) return scegli(r, a);
  let k = r() * tot;
  for (let i = 0; i < a.length; i++) {
    k -= pesi[i]!;
    if (k < 0) return a[i]!;
  }
  return a[a.length - 1]!;
}
