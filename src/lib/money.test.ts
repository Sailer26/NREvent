import assert from "node:assert/strict";
import { test } from "node:test";
import { ceilTo5, formatCHF, formatRate, lineAmount, parseCHF, parseRate, totals } from "./money";

test("totale con IVA 8.1% arrotondato per eccesso ai 5 centesimi", () => {
  // Prototipo P-2026-041: 2×2×180 + 1×2×150 + 4×2×40 + 1×2×450 = 2240 CHF
  const t = totals([
    { quantita: 2, giorni: 2, prezzoUnit: 18000 },
    { quantita: 1, giorni: 2, prezzoUnit: 15000 },
    { quantita: 4, giorni: 2, prezzoUnit: 4000 },
    { quantita: 1, giorni: 2, prezzoUnit: 45000 },
  ], 810);
  assert.equal(t.imponibile, 224000);
  assert.equal(t.iva, 18144); // 181.44
  assert.equal(t.totale, 242145); // 2421.44 -> 2421.45
  assert.equal(t.arrotondamento, 1);
});

test("IVA arrotondata al centesimo superiore", () => {
  const t = totals([{ quantita: 1, giorni: 1, prezzoUnit: 1001 }], 810); // 10.01 * 8.1% = 0.81081
  assert.equal(t.iva, 82);
  assert.equal(t.totale, 1085); // 10.83 -> 10.85
});

test("totale a zero", () => {
  assert.deepEqual(totals([], 810), { subtotale: 0, sconto: 0, imponibile: 0, iva: 0, arrotondamento: 0, totale: 0 });
});

test("ceilTo5", () => {
  assert.equal(ceilTo5(100), 100);
  assert.equal(ceilTo5(101), 105);
  assert.equal(ceilTo5(104), 105);
});

test("formatCHF e parseCHF", () => {
  assert.equal(formatCHF(242145), "CHF 2'421.45");
  assert.equal(formatCHF(5), "CHF 0.05");
  assert.equal(formatCHF(123456789, false), "1'234'567.89");
  assert.equal(parseCHF("1'234.5"), 123450);
  assert.equal(parseCHF("12,05"), 1205);
  assert.equal(parseCHF("CHF 90"), 9000);
  assert.equal(parseCHF("abc"), null);
  assert.equal(parseCHF("1.234"), null);
});

test("senza IVA o con altra aliquota", () => {
  const l = [{ quantita: 1, giorni: 1, prezzoUnit: 10001 }];
  assert.deepEqual(totals(l, 0), { subtotale: 10001, sconto: 0, imponibile: 10001, iva: 0, arrotondamento: 4, totale: 10005 });
  assert.equal(totals(l, 260).iva, 261); // 2.6% di 100.01 = 2.60026 -> 2.61
});

test("formatRate e parseRate", () => {
  assert.equal(formatRate(810), "8.1%");
  assert.equal(formatRate(800), "8%");
  assert.equal(formatRate(775), "7.75%");
  assert.equal(parseRate("8.1"), 810);
  assert.equal(parseRate("8,1 %"), 810);
  assert.equal(parseRate("7.75"), 775);
  assert.equal(parseRate("0"), 0);
  assert.equal(parseRate("101"), null);
  assert.equal(parseRate("8.123"), null);
  assert.equal(parseRate("abc"), null);
});

test("voce a prezzo fisso: i giorni non contano", () => {
  assert.equal(lineAmount({ quantita: 2, giorni: 3, prezzoUnit: 10000, forfait: true }), 20000);
  assert.equal(lineAmount({ quantita: 2, giorni: 3, prezzoUnit: 10000 }), 60000);
});

test("sconto sulla voce arrotondato per difetto (importo per eccesso)", () => {
  // 3 × 33.33 = 99.99, sconto 10% = 9.999 -> 9.99, importo 90.00
  assert.equal(lineAmount({ quantita: 3, giorni: 1, prezzoUnit: 3333, scontoBp: 1000 }), 9000);
});

test("sconto sul documento in % o in CHF, prima dell'IVA", () => {
  const l = [{ quantita: 1, giorni: 1, prezzoUnit: 100000 }];
  const p = totals(l, 810, { scontoBp: 1000 });
  assert.equal(p.sconto, 10000);
  assert.equal(p.imponibile, 90000);
  assert.equal(p.iva, 7290);
  const f = totals(l, 0, { scontoFisso: 15050 });
  assert.equal(f.imponibile, 84950);
  assert.equal(totals(l, 0, { scontoFisso: 999999 }).imponibile, 0); // mai sotto zero
});
