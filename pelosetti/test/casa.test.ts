import { expect, test } from "vitest";
import { MOBILI } from "../src/data/negozio";
import { compraMobile, nuovaPartita, posaMobile, postoLibero, primoPosto, riponiMobile, spostaMobile } from "../src/sim/partita";

test("i mobili non si sovrappongono e non escono dalla casa", () => {
  const s = nuovaPartita(5, 0, "Prova");
  s.monete = 9999;
  s.casa.livello = 4;
  for (const m of [...MOBILI, ...MOBILI]) {
    expect(compraMobile(s, m.id)).toBe(true);
    const p = primoPosto(s, m.id);
    if (p) expect(posaMobile(s, m.id, p.x, p.y)).toBe(true);
  }
  for (const a of s.casa.arredi) expect(postoLibero(s, a.tipo, a.x, a.y, a.uid)).toBe(true);
  const a = s.casa.arredi[0]!;
  expect(spostaMobile(s, a.uid, 99, 0)).toBe(false);
  const n = s.casa.arredi.length;
  riponiMobile(s, a.uid);
  expect(s.casa.arredi.length).toBe(n - 1);
});
