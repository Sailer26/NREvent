// Importi in centesimi di CHF. Arrotondamenti sempre per eccesso:
// IVA al centesimo superiore, totale ai 5 centesimi superiori.

export const IVA_PERMILLE = 81; // 8.1%

export type LineInput = { quantita: number; giorni: number; prezzoUnit: number };
export type Totals = { imponibile: number; iva: number; arrotondamento: number; totale: number };

export function lineAmount(l: LineInput): number {
  return l.quantita * l.giorni * l.prezzoUnit;
}

export function ceilTo5(cents: number): number {
  return Math.ceil(cents / 5) * 5;
}

export function totals(lines: LineInput[]): Totals {
  const imponibile = lines.reduce((s, l) => s + lineAmount(l), 0);
  const iva = Math.ceil((imponibile * IVA_PERMILLE) / 1000);
  const lordo = imponibile + iva;
  const totale = ceilTo5(lordo);
  return { imponibile, iva, arrotondamento: totale - lordo, totale };
}

/** 123450 -> "CHF 1'234.50" (apostrofo svizzero per le migliaia). */
export function formatCHF(cents: number, withCurrency = true): string {
  const neg = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const fr = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  const s = `${neg ? "−" : ""}${fr}.${String(abs % 100).padStart(2, "0")}`;
  return withCurrency ? `CHF ${s}` : s;
}

/** "1'234.5" / "1234,50" / "12" -> centesimi; null se non è un importo valido. */
export function parseCHF(input: string): number | null {
  const s = input.trim().replace(/^CHF\s*/i, "").replace(/['’\s]/g, "").replace(",", ".");
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return null;
  const [fr, rp = ""] = s.split(".");
  return Number(fr) * 100 + Number(rp.padEnd(2, "0"));
}
