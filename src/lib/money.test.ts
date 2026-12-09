import assert from "node:assert/strict";
import { test } from "node:test";
import { ceilTo5, formatCHF, parseCHF, totals } from "./money";

test("totale con IVA 8.1% arrotondato per eccesso ai 5 centesimi", () => {
  // Prototipo P-2026-041: 2×2×180 + 1×2×150 + 4×2×40 + 1×2×450 = 2240 CHF
  const t = totals([
    { quantita: 2, giorni: 2, prezzoUnit: 18000 },
    { quantita: 1, giorni: 2, prezzoUnit: 15000 },
    { quantita: 4, giorni: 2, prezzoUnit: 4000 },
    { quantita: 1, giorni: 2, prezzoUnit: 45000 },
  ]);
  assert.equal(t.imponibile, 224000);
  assert.equal(t.iva, 18144); // 181.44
  assert.equal(t.totale, 242145); // 2421.44 -> 2421.45
  assert.equal(t.arrotondamento, 1);
});

test("IVA arrotondata al centesimo superiore", () => {
  const t = totals([{ quantita: 1, giorni: 1, prezzoUnit: 1001 }]); // 10.01 * 8.1% = 0.81081
  assert.equal(t.iva, 82);
  assert.equal(t.totale, 1085); // 10.83 -> 10.85
});

test("totale a zero", () => {
  assert.deepEqual(totals([]), { imponibile: 0, iva: 0, arrotondamento: 0, totale: 0 });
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
