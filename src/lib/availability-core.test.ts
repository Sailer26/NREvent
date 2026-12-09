import assert from "node:assert/strict";
import { test } from "node:test";
import { peakUsage } from "./availability-core";

const d = (s: string) => new Date(s + "T00:00:00Z");

test("conta il giorno peggiore, non la somma", () => {
  const p = peakUsage(
    [
      { articoloId: "radio", quantita: 5, da: d("2027-01-10"), a: d("2027-01-12") },
      { articoloId: "radio", quantita: 2, da: d("2027-01-13"), a: d("2027-01-14") },
      { articoloId: "radio", quantita: 1, da: d("2027-01-12"), a: d("2027-01-13") },
    ],
    d("2027-01-10"),
    d("2027-01-14"),
  );
  assert.equal(p.get("radio"), 6); // il 12: 5 + 1
});

test("ignora i noleggi fuori dall'intervallo", () => {
  const p = peakUsage([{ articoloId: "mixer", quantita: 3, da: d("2027-01-10"), a: d("2027-01-12") }], d("2027-01-13"), d("2027-01-20"));
  assert.equal(p.get("mixer"), 0);
});
