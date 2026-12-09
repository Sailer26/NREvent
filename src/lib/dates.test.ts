import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDay, parseDay, rentalDays } from "./dates";

test("giorni di noleggio: primo e ultimo compresi", () => {
  assert.equal(rentalDays("2026-12-18", "2026-12-19"), 2);
  assert.equal(rentalDays("2026-12-31", null), 1);
  assert.equal(rentalDays("2026-12-31", "2027-01-02"), 3);
  assert.equal(rentalDays(null), 1);
  assert.equal(rentalDays("2026-12-19", "2026-12-18"), 1);
});

test("date non valide", () => {
  assert.equal(parseDay("2026-02-30"), null);
  assert.equal(parseDay("12.12.2026"), null);
  assert.equal(formatDay("2026-12-04"), "04.12.2026");
});
