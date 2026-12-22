import { describe, expect, it } from "vitest";
import { problemi } from "../src/sim/limiti";
import { gioca } from "../src/sim/strategie";
import { EVENTI } from "../src/data/eventi";
import { ASSI, type Stato } from "../src/sim/tipi";

describe("200 partite di 30 giorni", () => {
  const cuccia: number[] = [];
  const guai: string[] = [];
  let ripetuti = 0;
  for (let i = 0; i < 200; i++) {
    let primo = 0;
    const visti = new Map<string, number>();
    gioca(5000 + i, 30, "casuale", (s) => {
      guai.push(...problemi(s));
      if (!primo && s.casa.livello >= 1) primo = s.giorno - 1;
      for (const e of s.ricordi[0]!.eventi) {
        const g = visti.get(e.testo);
        if (g !== undefined && s.giorno - 1 - g <= 5) ripetuti++;
        visti.set(e.testo, s.giorno - 1);
      }
    });
    cuccia.push(primo);
  }
  it("nessun valore esce dai limiti e nessun testo resta vuoto", () => expect(guai).toEqual([]));
  it("la cuccia arriva di solito tra il giorno 3 e il 6", () => {
    expect(cuccia.filter((g) => g >= 3 && g <= 6).length / 200).toBeGreaterThan(0.6);
  });
  it("le ripetizioni entro 5 giorni sono rare (solo quando mancano alternative)", () => expect(ripetuti / 200).toBeLessThan(1));
});

describe("strategie opposte", () => {
  it("con lo stesso seme danno caratteri e amicizie diversi dopo 15 giorni", () => {
    const amici = (s: Stato) => Object.values(s.relazioni).filter((r) => r.punti >= 25).length;
    const somma = (s: Stato) => Object.values(s.relazioni).reduce((a, r) => a + r.punti, 0);
    let dA = 0, dS = 0;
    const n = 60;
    for (let i = 0; i < n; i++) {
      const a = gioca(900 + i, 15, "tenera"), b = gioca(900 + i, 15, "dura");
      expect(a.io.dna).toEqual(b.io.dna);
      const distanza = ASSI.reduce((x, k) => x + Math.abs(a.io.carattere[k] - b.io.carattere[k]), 0);
      expect(distanza).toBeGreaterThan(30);
      expect(a.io.carattere.gentile).toBeGreaterThan(b.io.carattere.gentile + 10);
      dA += amici(a) - amici(b);
      dS += somma(a) - somma(b);
    }
    expect(dA / n).toBeGreaterThan(1);
    expect(dS / n).toBeGreaterThan(80);
  });
});

it("i testi degli eventi sono almeno 80, unici e per ogni tipo", () => {
  expect(EVENTI.length).toBeGreaterThanOrEqual(80);
  expect(new Set(EVENTI.map((e) => e.id)).size).toBe(EVENTI.length);
  expect(new Set(EVENTI.map((e) => e.testo)).size).toBe(EVENTI.length);
  expect(new Set(EVENTI.map((e) => e.tipo)).size).toBe(7);
});
