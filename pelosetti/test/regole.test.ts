import { describe, expect, it } from "vitest";
import { OBIETTIVI } from "../src/data/obiettivi";
import { MOBILI } from "../src/data/negozio";
import { distanzaDNA, generaDNA, SOGLIA_UOVA, contrasto } from "../src/pet/dna";
import { impara, probabilitaRiuscita, servono } from "../src/sim/abilita";
import { spostaAsse } from "../src/sim/carattere";
import { fattorePrezzo } from "../src/sim/economia";
import { giornoDopo, rispondi, scegliObiettivo } from "../src/sim/giornata";
import { compraMobile, compraVestito, costruisciCasa, generaUova, nuovaPartita, posaMobile, pulisciNome, spostaMobile } from "../src/sim/partita";
import { raffredda, statoRelazione } from "../src/sim/relazioni";
import { rng } from "../src/sim/rng";
import { giocaGiorno } from "../src/sim/strategie";
import { ASSI } from "../src/sim/tipi";

describe("determinismo", () => {
  it("stesso seme e stesse scelte danno la stessa partita, anche salvando a metà", () => {
    const gioco = (salva: boolean) => {
      let s = nuovaPartita(42, 1, "Prova");
      for (let g = 0; g < 12; g++) {
        scegliObiettivo(s, g % 3);
        if (salva) s = JSON.parse(JSON.stringify(s));
        rispondi(s, (g * 2) % 3);
        if (salva) s = JSON.parse(JSON.stringify(s));
        giornoDopo(s);
      }
      return s;
    };
    expect(gioco(true)).toEqual(gioco(false));
  });
  it("semi diversi danno partite diverse", () => {
    expect(nuovaPartita(1, 0).io.dna).not.toEqual(nuovaPartita(2, 0).io.dna);
  });
});

describe("uova e DNA", () => {
  it("le tre uova sono sempre diverse tra loro, su 1000 semi", () => {
    for (let i = 0; i < 1000; i++) {
      const u = generaUova(i);
      for (const [a, b] of [[0, 1], [0, 2], [1, 2]] as const) expect(distanzaDNA(u[a]!.dna, u[b]!.dna)).toBeGreaterThanOrEqual(SOGLIA_UOVA);
      expect(new Set(u.map((x) => x.indole.indizio)).size).toBe(3);
      for (const x of u) for (const a of ASSI) {
        expect(x.indole.carattere[a]).toBeGreaterThanOrEqual(30);
        expect(x.indole.carattere[a]).toBeLessThanOrEqual(70);
      }
    }
  });
  it("i colori del DNA restano leggibili", () => {
    for (let i = 0; i < 1000; i++) {
      const d = generaDNA(i);
      expect(contrasto(d.colori[0], d.colori[1])).toBeGreaterThanOrEqual(1.45);
    }
  });
});

describe("regole", () => {
  it("probabilità: 25% di base, +7 per livello, limiti 10 e 95", () => {
    const s = nuovaPartita(3, 0);
    for (const a of ASSI) s.io.carattere[a] = 50;
    s.io.tratti = ["leale", "romantico"];
    expect(probabilitaRiuscita(s.io, "sport", 0)).toBeCloseTo(25);
    expect(probabilitaRiuscita(s.io, "sport", 100)).toBeCloseTo(30);
    s.io.abilita.sport.livello = 4;
    expect(probabilitaRiuscita(s.io, "sport", 0)).toBeCloseTo(53);
    s.io.abilita.sport.livello = 10;
    for (const a of ASSI) s.io.carattere[a] = 100;
    expect(probabilitaRiuscita(s.io, "sport", 100)).toBe(95);
  });
  it("esperienza, talenti e limite a 5 senza maestro", () => {
    const p = nuovaPartita(3, 0).io;
    const t = p.talenti[0]!, d = p.difficili[0]!;
    impara(p, t, true);
    expect(p.abilita[t].exp).toBe(15);
    impara(p, d, false);
    expect(p.abilita[d].exp).toBe(3.6);
    expect(servono(3)).toBe(56);
    for (let i = 0; i < 400; i++) impara(p, d, true);
    expect(p.abilita[d].livello).toBe(5);
    p.abilita[d].insegnata = true;
    for (let i = 0; i < 400; i++) impara(p, d, true);
    expect(p.abilita[d].livello).toBe(10);
  });
  it("il carattere si muove piano agli estremi", () => {
    expect(spostaAsse(50, 4)).toBe(54);
    expect(spostaAsse(82, 4)).toBe(84);
    expect(spostaAsse(18, -4)).toBe(16);
    expect(spostaAsse(99, 5)).toBe(100);
  });
  it("prezzi: al massimo 15% in più o in meno", () => {
    expect(fattorePrezzo(100)).toBeCloseTo(0.85);
    expect(fattorePrezzo(0)).toBeCloseTo(1.15);
  });
  it("soglie delle relazioni", () => {
    const r = nuovaPartita(3, 0).relazioni.c1!;
    expect(statoRelazione(r)).toBe("ignoto");
    r.incontrato = true;
    for (const [p, st] of [[-51, "nemico"], [-50, "antipatico"], [-16, "antipatico"], [-15, "conoscente"], [24, "conoscente"], [25, "amico"], [64, "amico"], [65, "migliore"]] as const) {
      r.punti = p;
      expect(statoRelazione(r)).toBe(st);
    }
  });
  it("un amico trascurato si raffredda ma non diventa nemico", () => {
    const s = nuovaPartita(3, 0);
    s.io.tratti = ["goloso", "vanitoso"];
    Object.assign(s.relazioni.c1!, { incontrato: true, punti: 30, ultimoContatto: 1 });
    s.giorno = 3;
    expect(raffredda(s, "c1")).toBeNull();
    for (s.giorno = 4; s.giorno < 60; s.giorno++) s.relazioni.c1!.punti += raffredda(s, "c1")?.delta ?? 0;
    expect(s.relazioni.c1!.punti).toBeGreaterThanOrEqual(20);
  });
  it("ci sono almeno 30 obiettivi e i tre del giorno sono sempre diversi e possibili", () => {
    expect(OBIETTIVI.length).toBeGreaterThanOrEqual(30);
    for (let i = 0; i < 40; i++) {
      const r = rng(i, "t");
      const s = nuovaPartita(i, 0);
      for (let g = 0; g < 15; g++) {
        expect(new Set(s.obiettivi.map((o) => o.testo)).size).toBe(3);
        for (const o of s.obiettivi) if (o.altro) expect(s.compagni.some((c) => c.id === o.altro)).toBe(true);
        giocaGiorno(s, "casuale", r);
      }
    }
  });
  it("la prima metà del giorno non cambia quando arriva la risposta", () => {
    const s = nuovaPartita(8, 2);
    scegliObiettivo(s, 0);
    const prima = structuredClone(s.giornata!.eventi);
    rispondi(s, 1);
    expect(s.giornata!.eventi.slice(0, prima.length)).toEqual(prima);
    expect(s.giornata!.tappe).toHaveLength(4);
  });
});

describe("casa e negozio", () => {
  it("la casa richiede monete e Costruzione", () => {
    const s = nuovaPartita(1, 0);
    s.monete = 100;
    expect(costruisciCasa(s)).toBe(false);
    s.io.abilita.costruzione.livello = 1;
    expect(costruisciCasa(s)).toBe(true);
    expect([s.casa.livello, s.monete]).toEqual([1, 40]);
  });
  it("mobili sulla griglia senza sovrapposizioni", () => {
    expect(MOBILI.length).toBeGreaterThanOrEqual(16);
    const s = nuovaPartita(1, 0);
    s.monete = 500;
    expect(compraMobile(s, "pianoforte")).toBe(false);
    expect(compraMobile(s, "pianta") && compraMobile(s, "palla")).toBe(true);
    expect(posaMobile(s, "pianta", 0, 0)).toBe(true);
    expect(posaMobile(s, "palla", 0, 0)).toBe(false);
    expect(posaMobile(s, "palla", 1, 0)).toBe(true);
    expect(spostaMobile(s, 2, 9, 0)).toBe(false);
    expect(compraVestito(s, "sciarpa")).toBe(true);
    expect(s.indossa).toEqual(["sciarpa"]);
  });
  it("nomi: 2-14 caratteri, testo semplice", () => {
    expect(pulisciNome(" a ")).toBeNull();
    expect(pulisciNome("  Bru   scolo ")).toBe("Bru scolo");
    expect(pulisciNome("quindicicaratte")).toBeNull();
  });
});
