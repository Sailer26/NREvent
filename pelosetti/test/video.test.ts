import { expect, test } from "vitest";
import { giornoDopo, rispondi, scegliObiettivo } from "../src/sim/giornata";
import { nuovaPartita } from "../src/sim/partita";
import { regia } from "../src/video/regia";

test("il copione racconta solo eventi veri, dura 12-20 secondi ed è ripetibile", () => {
  for (let seme = 1; seme <= 60; seme++) {
    const s = nuovaPartita(seme, seme % 3);
    for (let g = 0; g < 8; g++) {
      scegliObiettivo(s, (seme + g) % 3);
      rispondi(s, g % 3);
      const veri = s.giornata!.eventi.map((e) => e.testo), r = s.ricordi[0]!;
      const c = regia(r);
      expect(c.durata).toBeGreaterThanOrEqual(12);
      expect(c.durata).toBeLessThanOrEqual(20);
      const scene = c.quadri.filter((q) => q.tipo === "scena");
      expect(scene.length).toBe(3);
      for (const q of c.quadri) if (q.tipo !== "apertura") {
        expect(veri).toContain(q.evento.testo);
        for (const id of q.evento.altri) expect(r.attori.some((a) => a.id === id)).toBe(true);
      }
      expect(new Set(scene.map((q) => q.evento.testo)).size).toBe(3);
      // Anche dopo un salvataggio il video resta lo stesso.
      expect(regia(JSON.parse(JSON.stringify(r)))).toEqual(c);
      giornoDopo(s);
    }
  }
});
