import { expect, it } from "vitest";
import { sistemaTappe, intorno, vaiVerso } from "../src/city/libero";
import { posti, PORTE } from "../src/city/mappa";
import { CASA_MIA, creaOrario } from "../src/city/orario";
import { inCasa, livelloDi, postiCasa, siPassa, stradaInCasa } from "../src/sim/case";
import { faiQui, finisciLibera, iniziaLibera, rispondi } from "../src/sim/giornata";
import { problemi } from "../src/sim/limiti";
import { nuovaPartita } from "../src/sim/partita";
import { gioca } from "../src/sim/strategie";
import type { Arredo } from "../src/sim/tipi";

it("120 partite libere da 30 giorni: valori nei limiti, ricordi pieni, stessa partita con le stesse scelte", () => {
  let visite = 0, ospiti = 0;
  for (let i = 0; i < 120; i++) gioca(700 + i, 30, "vagabonda", (s) => {
    expect(problemi(s)).toEqual([]);
    const r = s.ricordi[0]!;
    expect(r.eventi.length).toBeGreaterThanOrEqual(2);
    visite += r.eventi.filter((e) => e.visita).length;
    expect(s.casa.ospiti).toEqual([]);
    for (const c of s.compagni) ospiti += s.relazioni[c.id]!.episodi.filter((e) => e.testo === "È venuto a trovarlo.").length;
  });
  expect(visite).toBeGreaterThan(150);
  expect(ospiti).toBeGreaterThan(50);
  expect(gioca(3, 12, "vagabonda")).toEqual(gioca(3, 12, "vagabonda"));
});

it("nessuna casa supera mai i suoi posti e chi è dentro ci sta una volta sola", () => {
  for (let i = 0; i < 40; i++) gioca(i, 15, "casuale", (s) => {
    for (let t = 0; t < 4; t++) {
      const case_ = inCasa(s, s.compagni.reduce((p, c) => ({ ...p, [c.id]: ["casa", "casa", "casa", "casa"] }), {}), t), tutti = Object.values(case_).flat();
      expect(new Set(tutti).size).toBe(tutti.length);
      expect(tutti.length).toBe(s.compagni.length);
      for (const [id, d] of Object.entries(case_)) expect(d.length).toBeLessThan(postiCasa(livelloDi(s, s.compagni.find((c) => c.id === id)!)) + (d.length === 1 ? 1 : 0));
    }
  });
  expect([0, 1, 2, 3, 4].map(postiCasa)).toEqual([2, 3, 4, 6, 8]);
});

it("i tappeti si attraversano, gli altri mobili si aggirano o bloccano", () => {
  const m = (tipo: string, x: number, y: number, uid = x * 10 + y): Arredo => ({ uid, tipo, x, y });
  expect(siPassa("tappeto") && siPassa("cuscino")).toBe(true);
  expect(siPassa("letto") || siPassa("pianta")).toBe(false);
  expect(stradaInCasa(0, [m("tappeto", 1, 0)], [0, 0], [3, 0])).toHaveLength(3);
  expect(stradaInCasa(0, [m("pianta", 1, 0)], [0, 0], [3, 0])).toHaveLength(5);
  expect(stradaInCasa(0, [0, 1, 2, 3].map((y) => m("pianta", 1, y)), [0, 0], [3, 0])).toBeNull();
  expect(stradaInCasa(0, [m("pianta", 3, 0)], [0, 0], [3, 0])).toBeNull();
});

it("in una giornata libera cammina dove si tocca, agisce lì e la sera torna a casa", () => {
  const s = nuovaPartita(12, 0);
  iniziaLibera(s, CASA_MIA);
  const g = s.giornata!;
  let o = creaOrario(s, g), t = 0;
  for (const l of ["campo", "officina"] as const) {
    t = vaiVerso(g, o, t, posti(l)[0]!) + 0.01;
    o = creaOrario(s, g);
    expect(o.figura("io", t).x).toBeCloseTo(posti(l)[0]![0], 1);
    expect(intorno(s, o, t).luogo).toBe(l);
    faiQui(s, l);
    sistemaTappe(s, t);
    o = creaOrario(s, g);
    expect(o.scena(t + 2)?.evento.luogo).toBe(l);
    t = o.fineTappa.at(-1)!;
    if (s.fase === "momento") rispondi(s, 0);
  }
  // Cambiare idea a metà strada non lo fa saltare altrove.
  vaiVerso(g, o, t, PORTE[0]!);
  o = creaOrario(s, g);
  const prima = o.figura("io", t + 1);
  vaiVerso(g, o, t + 1, posti("piazza")[0]!);
  const dopo = creaOrario(s, g).figura("io", t + 1);
  expect(Math.hypot(prima.x - dopo.x, prima.y - dopo.y)).toBeLessThan(0.05);
  expect(s.fase).toBe("libera");
  finisciLibera(s);
  sistemaTappe(s, t + 1);
  o = creaOrario(s, g);
  expect(s.fase).toBe("sera");
  expect(o.figura("io", o.durata).x).toBeCloseTo(CASA_MIA[0], 1);
  expect(o.luce(o.durata)).toBeCloseTo(1, 2);
});
