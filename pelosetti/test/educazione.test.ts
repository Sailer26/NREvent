import { expect, it } from "vitest";
import { MOMENTI } from "../src/data/momenti";
import { vincitePerRisposta } from "../src/sim/confronto";

it("ogni risposta sposta un asse di 2-5 punti e nessuna domina le altre sulla carta", () => {
  expect(MOMENTI.length).toBeGreaterThanOrEqual(20);
  for (const m of MOMENTI) {
    for (const r of m.risposte) {
      expect(Math.abs(r.delta)).toBeGreaterThanOrEqual(2);
      expect(Math.abs(r.delta)).toBeLessThanOrEqual(5);
    }
    const voti = m.risposte.map((r) => [r.umore, r.relazione ?? 0, r.reputazione ?? 0, r.monete ?? 0, r.energia ?? 0, r.asse === "gentile" ? r.delta : 0, r.asse === "sereno" ? r.delta : 0, r.asse === "diligente" ? r.delta : 0, r.asse === "socievole" ? r.delta : 0, r.asse === "curioso" ? r.delta : 0]);
    for (const [i, a] of voti.entries()) {
      const domina = voti.every((b, j) => i === j || a.every((x, k) => x >= b[k]!));
      expect(domina, `${m.id}: «${m.risposte[i]!.testo}» domina`).toBe(false);
    }
  }
});

it("in 200 partite nessuna risposta è sempre la migliore", () => {
  const v = vincitePerRisposta(200, 30, 7000);
  expect(Object.keys(v).length).toBeGreaterThanOrEqual(20);
  for (const [id, { vittorie }] of Object.entries(v)) {
    const tot = vittorie.reduce((a, b) => a + b, 0);
    if (tot >= 12) expect(Math.max(...vittorie) / tot, `${id}: ${vittorie}`).toBeLessThan(0.85);
  }
}, 60000);
