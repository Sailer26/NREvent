import { expect, it } from "vitest";
import { apri, SalvataggioNonValido } from "../src/save/salvataggio";
import { giornoDopo, rispondi, scegliObiettivo } from "../src/sim/giornata";
import { nuovaPartita } from "../src/sim/partita";

const salva = () => {
  const stato = nuovaPartita(5, 1);
  scegliObiettivo(stato, 0);
  return JSON.parse(JSON.stringify({ schema: 2, stato, prima: null, tempo: 12, audio: { effetti: true, musica: false } }));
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
  expect(v.schema).toBe(2);
  expect(v.stato.storia).toEqual([]);
  expect(v.audio).toEqual({ effetti: false, musica: false });
});
it("una partita dello schema 1 continua e riceve le storie", () => {
  const s = salva();
  s.schema = 1;
  s.prima = structuredClone(s.stato);
  for (const x of [s.stato, s.prima]) for (const k of ["trama", "trameFatte", "finali"]) delete x[k];
  const v = apri(s);
  expect(v.schema).toBe(2);
  expect(v.stato.trama).toBeNull();
  expect(v.prima!.finali).toEqual([]);
  rispondi(v.stato, 0);
  for (let i = 0; i < 4; i++) {
    giornoDopo(v.stato);
    scegliObiettivo(v.stato, 0);
    rispondi(v.stato, 0);
  }
  expect(v.stato.trama ?? v.stato.trameFatte[0]).toBeTruthy();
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
