import { expect, it } from "vitest";
import { GIORNI_SPECIALI } from "../src/data/speciali";
import { TRAME } from "../src/data/storie";
import { specialeDel } from "../src/sim/speciali";
import { gioca } from "../src/sim/strategie";
import { creaOrario } from "../src/city/orario";

it("dal giorno 6 al 40 quasi ogni giorno ha una puntata o è speciale, e i giorni di fila vuoti sono rari", () => {
  const conta = [0, 0, 0], finali = new Set<string>(), quanti: number[] = [];
  let vuotiDiFila = 0, durataMax = 0;
  for (let i = 0; i < 80; i++) {
    let vuoto = 0;
    const st = gioca(300 + i, 40, "casuale", (s) => {
      const r = s.ricordi[0]!;
      const orario = r.giorno;
      if (orario < 6) return;
      const pieno = !!r.puntata || !!r.speciale;
      vuoto = pieno ? 0 : vuoto + 1;
      if (vuoto > 1) vuotiDiFila++;
      for (const e of r.eventi) expect(e.testo + e.dice).not.toMatch(/[{}]/);
    });
    for (const f of st.finali) {
      finali.add(f);
      conta[Number(f.at(-1))]!++;
    }
    quanti.push(st.finali.length);
    durataMax = Math.max(durataMax, creaOrario(st, null).durata);
  }
  console.log("finali per tipo", conta, "diversi", finali.size, "per partita", quanti.reduce((a, b) => a + b) / quanti.length, "vuoti di fila", vuotiDiFila);
  expect(finali.size).toBe(TRAME.length * 3);
  expect(vuotiDiFila / 80).toBeLessThan(0.5);
  for (const c of conta) expect(c / conta.reduce((a, b) => a + b)).toBeGreaterThan(0.12);
});

it("i giorni speciali sono uno ogni 2-3 giorni e non si ripetono prima di averli visti tutti", () => {
  for (let seme = 0; seme < 50; seme++) {
    const g = Array.from({ length: 60 }, (_, i) => [i + 1, specialeDel(seme, i + 1)?.id] as const).filter((x) => x[1]);
    expect(g[0]![0]).toBe(5);
    for (let i = 1; i < g.length; i++) expect([2, 3]).toContain(g[i]![0] - g[i - 1]![0]);
    expect(new Set(g.slice(0, GIORNI_SPECIALI.length).map((x) => x[1])).size).toBe(GIORNI_SPECIALI.length);
    // Chiedere prima un giorno lontano non cambia il calendario.
    specialeDel(seme, 300);
    expect(specialeDel(seme, g[3]![0])?.id).toBe(g[3]![1]);
  }
});

it("i posti chiusi restano vuoti e i testi stanno nelle didascalie", () => {
  for (let i = 0; i < 40; i++) gioca(i, 25, "casuale", (s) => {
    const r = s.ricordi[0]!;
    const chiusi = GIORNI_SPECIALI.find((x) => x.id === r.speciale)?.chiusi ?? [];
    for (const e of r.eventi) expect(chiusi).not.toContain(e.luogo);
  });
  const testi = [...TRAME.flatMap((t) => [...t.capitoli.flatMap((c) => c.scelte.flatMap((x) => [x.si[0], x.no[0]])), ...t.finali.map((f) => f.testo)]), ...GIORNI_SPECIALI.flatMap((g) => g.eventi.map((e) => e[0]))];
  for (const t of testi) expect(t.length, t).toBeLessThanOrEqual(95);
});
