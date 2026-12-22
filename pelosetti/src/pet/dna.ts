/** DNA del pelosetto: solo dati, nessun disegno. Tutto quello che serve per ridisegnarlo identico. */
import { limita, mescola, rng, scegli, scegliPesato, tra, type Rng } from "../sim/rng";

export const FORME = ["palla", "pera", "uovo", "panino", "fagiolo", "campana", "botte"] as const;
export const MOTIVI = ["tinta", "macchie", "strisce", "maschera", "duetoni"] as const;
export const ORECCHIE = ["tonde", "punta", "lunghe", "pendenti", "ventaglio", "foglia", "ciuffi", "cornetto"] as const;
export const TESTE = ["ciuffo", "cresta", "corna", "antenne", "germoglio", "ricciolo", "ponpon", "frangia"] as const;
export const CODE = ["pompon", "lunga", "volpe", "ricciola", "fiamma", "pala", "doppia"] as const;
export const BOCCHE = ["sorriso", "dentino", "gatto", "piccola", "larga", "zanne"] as const;

export interface DNA {
  v: 1;
  seme: number;
  forma: (typeof FORME)[number];
  larghezza: number;
  altezza: number;
  /** Principale, secondario, dettagli. */
  colori: [string, string, string];
  pelo: number;
  motivo: (typeof MOTIVI)[number];
  orecchie: (typeof ORECCHIE)[number];
  testa: (typeof TESTE)[number];
  coda: (typeof CODE)[number];
  bocca: (typeof BOCCHE)[number];
  occhi: { numero: 1 | 2 | 3; misura: number; distanza: number; colore: string };
}

/** Terne armoniche: principale, secondario ben staccato, dettagli. */
const TAVOLOZZE: [string, string, string][] = [
  ["#e8743b", "#ffe3b8", "#8c3b2a"], ["#f2a03d", "#fff0cf", "#b04a2f"], ["#f4c542", "#fff6d6", "#c9682b"], ["#d9534a", "#ffd9c7", "#7a2740"],
  ["#c9476b", "#ffd3dc", "#6d2450"], ["#f08a9b", "#fff0ee", "#b3415f"], ["#a85bb0", "#f0d5f5", "#5b2a72"], ["#7c64c4", "#dcd5fa", "#3d2f7d"],
  ["#5b83d6", "#dbe8ff", "#2c4793"], ["#3f9bbf", "#d3f1f4", "#1f5876"], ["#35a39a", "#d8f5e4", "#176060"], ["#4fae6e", "#e2f6cf", "#246744"],
  ["#8bb948", "#f3f8cc", "#4c722a"], ["#b9a23a", "#fbf1c4", "#6b5a1e"], ["#a9714b", "#f5dcc0", "#5b3524"], ["#7d5a50", "#ecd2c2", "#3f2a2a"],
  ["#8d97a8", "#eef1f4", "#475064"], ["#f3e6d3", "#c98f6b", "#80503a"], ["#f6efe6", "#7fa6c9", "#3f628a"], ["#4d5570", "#c3cbe4", "#f2b84b"],
  ["#4a3f55", "#e8a7b8", "#f4d06f"], ["#ef9f76", "#6e4a6b", "#4b2e4f"], ["#6fc2b0", "#f4775f", "#a83a3a"], ["#f0c9a0", "#d9653b", "#7f3322"],
  ["#c4dba0", "#5f8f5b", "#33573d"], ["#e6b3d1", "#8558a5", "#50306f"], ["#9fd0ea", "#3e6ea8", "#23406f"], ["#ffcf70", "#d2553f", "#7e2c2c"],
];

export function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((c) => limita(Math.round(c), 0, 255).toString(16).padStart(2, "0")).join("");

/** Schiarisce (k > 0) o scurisce (k < 0) verso una tinta calda, mai verso il grigio puro. */
export function tono(h: string, k: number): string {
  const [r, g, b] = hexRgb(h);
  const [R, G, B] = k > 0 ? [255, 250, 238] : [52, 22, 48];
  const q = Math.abs(k);
  return rgbHex(r + (R - r) * q, g + (G - g) * q, b + (B - b) * q);
}
export function mescolaColori(a: string, b: string, k: number): string {
  const x = hexRgb(a), y = hexRgb(b);
  return rgbHex(x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k);
}
export function luminanza(h: string): number {
  const [r, g, b] = hexRgb(h).map((c) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrasto(a: string, b: string): number {
  const x = luminanza(a), y = luminanza(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const variaColore = (r: Rng, h: string, q: number) => {
  const [a, b, c] = hexRgb(h);
  return rgbHex(a + tra(r, -q, q), b + tra(r, -q, q), c + tra(r, -q, q));
};

export function generaDNA(seme: number): DNA {
  const r = rng("dna", seme);
  const t = scegli(r, TAVOLOZZE);
  const principale = variaColore(r, t[0], 12);
  let secondario = variaColore(r, t[1], 8);
  for (let i = 0; i < 8 && contrasto(principale, secondario) < 1.6; i++)
    secondario = tono(secondario, luminanza(principale) > 0.35 ? -0.15 : 0.15);
  return {
    v: 1,
    seme,
    forma: scegli(r, FORME),
    larghezza: +tra(r, 0.9, 1.12).toFixed(3),
    altezza: +tra(r, 0.9, 1.12).toFixed(3),
    colori: [principale, secondario, variaColore(r, t[2], 8)],
    pelo: +r().toFixed(3),
    motivo: scegli(r, MOTIVI),
    orecchie: scegli(r, ORECCHIE),
    testa: scegli(r, TESTE),
    coda: scegli(r, CODE),
    bocca: scegli(r, BOCCHE),
    occhi: {
      numero: scegliPesato(r, [2, 1, 3] as const, (n) => (n === 2 ? 88 : n === 1 ? 7 : 5)),
      misura: +tra(r, 0.85, 1.2).toFixed(3),
      distanza: +tra(r, 0.85, 1.25).toFixed(3),
      colore: scegli(r, ["#3a2430", "#2b3350", "#2f4a3a", "#5a3320", "#4a2f66", "#1f4c5c"]),
    },
  };
}

/** Quanto sono diversi due pelosetti, da 0 (gemelli) a circa 1. Conta colore, forma, orecchie e testa. */
export function distanzaDNA(a: DNA, b: DNA): number {
  const x = hexRgb(a.colori[0]), y = hexRgb(b.colori[0]);
  const colore = Math.min(1, Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) / 170);
  return (
    colore * 0.4 +
    (a.forma !== b.forma ? 0.15 : 0) +
    (a.orecchie !== b.orecchie ? 0.18 : 0) +
    (a.testa !== b.testa ? 0.14 : 0) +
    (a.motivo !== b.motivo ? 0.07 : 0) +
    (a.coda !== b.coda ? 0.06 : 0)
  );
}

export const SOGLIA_UOVA = 0.62;
export const SOGLIA_CITTA = 0.4;

/** Genera DNA nuovi finché non è abbastanza diverso da quelli già scelti. */
export function dnaDiverso(seme: number, altri: DNA[], soglia: number): DNA {
  let migliore = generaDNA(seme), distanzaMigliore = -1;
  for (let i = 0; i < 400; i++) {
    const d = generaDNA((seme + i * 7919) >>> 0);
    const m = Math.min(1, ...altri.map((o) => distanzaDNA(d, o)));
    if (m > distanzaMigliore) [migliore, distanzaMigliore] = [d, m];
    if (m >= soglia) break;
  }
  return migliore;
}

export const ordineCasuale = (seme: number, n: number) => mescola(rng("ordine", seme), Array.from({ length: n }, (_, i) => i));

/** Ricostruisce un DNA da dati non fidati. Restituisce null se qualcosa non torna. */
export function validaDNA(x: unknown): DNA | null {
  if (typeof x !== "object" || !x) return null;
  const d = x as Record<string, unknown>;
  const num = (v: unknown, a: number, b: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= a && v <= b;
  const uno = <T extends string>(v: unknown, l: readonly T[]): v is T => l.includes(v as T);
  const hex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/.test(v);
  const o = d.occhi as Record<string, unknown> | undefined;
  const c = d.colori;
  if (d.v !== 1 || !num(d.seme, 0, 4294967295) || !Number.isInteger(d.seme) || !uno(d.forma, FORME) || !num(d.larghezza, 0.8, 1.25) || !num(d.altezza, 0.8, 1.25) ||
    !num(d.pelo, 0, 1) || !uno(d.motivo, MOTIVI) || !uno(d.orecchie, ORECCHIE) || !uno(d.testa, TESTE) || !uno(d.coda, CODE) || !uno(d.bocca, BOCCHE) ||
    !Array.isArray(c) || c.length !== 3 || !c.every(hex) || typeof o !== "object" || !o || ![1, 2, 3].includes(o.numero as number) ||
    !num(o.misura, 0.7, 1.4) || !num(o.distanza, 0.7, 1.4) || !hex(o.colore)) return null;
  return {
    v: 1, seme: d.seme, forma: d.forma, larghezza: d.larghezza, altezza: d.altezza, colori: [c[0], c[1], c[2]], pelo: d.pelo, motivo: d.motivo,
    orecchie: d.orecchie, testa: d.testa, coda: d.coda, bocca: d.bocca,
    occhi: { numero: o.numero as 1 | 2 | 3, misura: o.misura, distanza: o.distanza, colore: o.colore },
  };
}
