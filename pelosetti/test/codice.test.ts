import { expect, test } from "vitest";
import { creaCodice, leggiCodice } from "../src/save/codice";
import { nuovaPartita } from "../src/sim/partita";
import { hash } from "../src/sim/rng";

const p = (seme: number, nome = "Ciuffo") => nuovaPartita(seme, seme % 3, nome).io;
const errore = (c: string) => { const r = leggiCodice(c); return r.ok ? null : r.errore; };
const sigilla = (x: unknown) => {
  const corpo = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(x)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `PELO1.${corpo}.${hash("pelo", corpo).toString(36).padStart(7, "0")}`;
};
const apri = (c: string) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/")), (k) => k.charCodeAt(0))));

test("andata e ritorno, anche con accenti e a capo", () => {
  for (let i = 1; i <= 300; i++) {
    const a = p(i, i % 2 ? "Nuvolò è" : "Ciuffo"), c = creaCodice(a);
    const r = leggiCodice(`Ciao! Ecco il mio:\n${c.slice(0, 40)}\n ${c.slice(40)}\n`);
    expect(r.ok).toBe(true);
    if (r.ok) expect({ ...r.pelosetto, abilita: null, id: "io" }).toEqual({ ...a, abilita: null });
  }
});
test("un codice sbagliato ha sempre un motivo chiaro", () => {
  const c = creaCodice(p(4));
  expect(errore("  ")).toBe("vuoto");
  expect(errore("ciao")).toBe("formato");
  expect(errore(c.replace("PELO1", "PELO9"))).toBe("versione");
  expect(errore(c.slice(0, -20))).toBe("rovinato");
  for (let i = 6; i < c.length - 9; i += 7) expect(errore(c.slice(0, i) + (c[i] === "A" ? "B" : "A") + c.slice(i + 1))).toBe("rovinato");
});
test("dati falsi con il controllo giusto vengono rifiutati", () => {
  const x = apri(creaCodice(p(4)));
  const con = (i: number, v: unknown) => sigilla(x.map((k: unknown, j: number) => (j === i ? v : k)));
  expect(errore(sigilla(x))).toBeNull();
  for (const [i, v] of [[0, "x"], [0, 5], [0, "n".repeat(40)], [1, []], [2, [1, 2, 3, 4, 999]], [2, [1, 2, 3, 4, null]], [3, [1, 1]], [3, [0, 99]], [4, [99, 0, 0, 0, 0, 0]], [5, [0, 0]]] as const) expect(errore(con(i, v))).toBe("contenuto");
  expect(errore(sigilla({ a: 1 }))).toBe("contenuto");
  // Un nome con HTML dentro resta testo semplice.
  const r = leggiCodice(con(0, "<b>x</b>"));
  expect(r.ok && r.pelosetto.nome).toBe("<b>x</b>");
});
