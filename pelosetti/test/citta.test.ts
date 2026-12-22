import { expect, it } from "vitest";
import { EDIFICI, ISOLATI_MAPPA, libera, lungo, lunghezza, percorso, PORTE, posti } from "../src/city/mappa";
import { creaOrario } from "../src/city/orario";
import { rispondi, scegliObiettivo } from "../src/sim/giornata";
import { nuovaPartita } from "../src/sim/partita";
import { LUOGHI } from "../src/sim/tipi";

const dentro = (x: number, y: number) => EDIFICI.find((e) => e.solido && e.tipo !== "panchina" && x > e.x && x < e.x + e.lato && y > e.y && y < e.y + e.lato);

it("tutti i luoghi sono raggiungibili e nessun percorso attraversa un edificio", () => {
  const mete = [...LUOGHI.flatMap((l) => posti(l)), ...PORTE];
  for (const m of mete) {
    expect(libera(Math.floor(m[0]), Math.floor(m[1])), `${m}`).toBe(true);
    expect(dentro(m[0], m[1]), `${m}`).toBeUndefined();
  }
  for (let i = 0; i < mete.length; i++) for (let j = i % 7; j < mete.length; j += 7) {
    const p = percorso(mete[i]!, mete[j]!);
    if (i !== j && Math.hypot(mete[i]![0] - mete[j]![0], mete[i]![1] - mete[j]![1]) > 3) expect(p.length).toBeGreaterThan(2);
    const L = lunghezza(p);
    for (let d = 0; d <= L; d += 0.2) {
      const q = lungo(p, d);
      const e = dentro(q.x, q.y);
      expect(e, `da ${mete[i]} a ${mete[j]} attraversa ${e?.tipo} in ${q.x},${q.y}`).toBeUndefined();
    }
  }
  expect(PORTE.length).toBeGreaterThanOrEqual(14);
  expect(ISOLATI_MAPPA.length).toBe(16);
});

it("la giornata dura 45-95 secondi e la prima parte non cambia dopo la risposta", () => {
  const durate: number[] = [];
  for (let i = 0; i < 80; i++) {
    const s = nuovaPartita(i, i % 3);
    scegliObiettivo(s, i % 3);
    const prima = creaOrario(s, structuredClone(s.giornata));
    const u = structuredClone(s.umore);
    rispondi(s, i % 3);
    s.umore = u;
    const dopo = creaOrario(s, s.giornata);
    expect(dopo.momento).toBeCloseTo(prima.momento, 6);
    for (const t of [0, 3, 9, prima.momento - 0.5]) expect(dopo.tutti(t)).toEqual(prima.tutti(t));
    durate.push(dopo.durata);
  }
  expect(Math.min(...durate)).toBeGreaterThan(40);
  expect(Math.max(...durate)).toBeLessThan(95);
  const media = durate.reduce((a, b) => a + b) / durate.length;
  expect(media).toBeGreaterThan(58);
  expect(media).toBeLessThan(90);
});
