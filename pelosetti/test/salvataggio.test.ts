import { expect, it } from "vitest";
import { apri, SalvataggioNonValido } from "../src/save/salvataggio";
import { scegliObiettivo } from "../src/sim/giornata";
import { nuovaPartita } from "../src/sim/partita";

const salva = () => {
  const stato = nuovaPartita(5, 1);
  scegliObiettivo(stato, 0);
  return JSON.parse(JSON.stringify({ schema: 1, stato, prima: null, tempo: 12, audio: { effetti: true, musica: false } }));
};

it("un salvataggio a metà giornata si riapre identico", () => {
  const s = salva();
  expect(apri(structuredClone(s))).toEqual(s);
});
it("lo schema 0 viene migrato", () => {
  const s = salva();
  delete s.schema;
  delete s.stato.storia;
  delete s.stato.tutorial;
  s.audio = false;
  const v = apri(s);
  expect(v.schema).toBe(1);
  expect(v.stato.storia).toEqual([]);
  expect(v.audio).toEqual({ effetti: false, musica: false });
});
it("file rovinati, futuri o estranei danno un messaggio chiaro", () => {
  expect(() => apri({})).toThrow(SalvataggioNonValido);
  expect(() => apri({ ...salva(), schema: 99 })).toThrow(/più nuova/);
  const a = salva();
  a.stato.io.dna.colori = ["rosso", "", ""];
  expect(() => apri(a)).toThrow(/rovinato/);
  const b = salva();
  b.stato.monete = -5;
  expect(() => apri(b)).toThrow(/non validi/);
});
