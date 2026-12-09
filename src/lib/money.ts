// Importi in centesimi di CHF. Arrotondamenti sempre per eccesso:
// IVA al centesimo superiore, totale ai 5 centesimi superiori.

/** Aliquota IVA in centesimi di punto percentuale: 810 = 8.10%. 0 = senza IVA. */
export type IvaBp = number;

/**
 * Voce: al giorno (quantità × giorni × prezzo) o a prezzo fisso (quantità × prezzo, i giorni non contano),
 * con uno sconto facoltativo in centesimi di punto (1000 = 10%).
 */
export type LineInput = { quantita: number; giorni: number; prezzoUnit: number; forfait?: boolean; scontoBp?: number };
/** Sconto sul documento: in percentuale (scontoBp) oppure in CHF (scontoFisso); vale la percentuale se c'è. */
export type DocDiscount = { scontoBp?: number; scontoFisso?: number };
export type Totals = { subtotale: number; sconto: number; imponibile: number; iva: number; arrotondamento: number; totale: number };

export function lineGross(l: LineInput): number {
  return l.quantita * (l.forfait ? 1 : l.giorni) * l.prezzoUnit;
}

/** Sconto della voce, arrotondato per difetto: l'importo resta arrotondato per eccesso. */
export function lineDiscount(l: LineInput): number {
  return l.scontoBp ? Math.floor((lineGross(l) * l.scontoBp) / 10_000) : 0;
}

export function lineAmount(l: LineInput): number {
  return lineGross(l) - lineDiscount(l);
}

export function docDiscount(subtotale: number, d: DocDiscount = {}): number {
  if (d.scontoBp) return Math.floor((subtotale * d.scontoBp) / 10_000);
  return Math.min(d.scontoFisso ?? 0, subtotale);
}

/** Gli importi che la fattura registra (senza subtotale e sconto, ricavabili dalle voci). */
export function storedTotals(t: Totals) {
  return { imponibile: t.imponibile, iva: t.iva, arrotondamento: t.arrotondamento, totale: t.totale };
}

export function ceilTo5(cents: number): number {
  return Math.ceil(cents / 5) * 5;
}

export function totals(lines: LineInput[], ivaBp: IvaBp, discount: DocDiscount = {}): Totals {
  const subtotale = lines.reduce((s, l) => s + lineAmount(l), 0);
  const sconto = docDiscount(subtotale, discount);
  const imponibile = subtotale - sconto;
  const iva = ivaBp > 0 ? Math.ceil((imponibile * ivaBp) / 10_000) : 0;
  const lordo = imponibile + iva;
  const totale = ceilTo5(lordo);
  return { subtotale, sconto, imponibile, iva, arrotondamento: totale - lordo, totale };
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

/** 810 -> "8.1%", 250 -> "2.5%". */
export function formatRate(bp: IvaBp): string {
  return `${(bp / 100).toFixed(2).replace(/\.?0+$/, "")}%`;
}

/** "8.1" o "8,1" -> 810; null se non valida (0–100%, al massimo 2 decimali). */
export function parseRate(input: string): IvaBp | null {
  const m = input.trim().replace(",", ".").replace(/%$/, "").trim().match(/^(\d{1,3})(?:\.(\d{1,2}))?$/);
  if (!m) return null;
  const bp = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return bp <= 10_000 ? bp : null;
}
