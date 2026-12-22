/**
 * L'orario di una giornata: dato un istante, dice dove sono tutti e cosa fanno.
 * È una funzione pura del tempo: pausa, velocità e salti non possono cambiare il risultato.
 */
import { FUMETTI_CITTA } from "../data/testi";
import { statoRelazione } from "../sim/relazioni";
import { hash } from "../sim/rng";
import type { Azione, Espressione, Evento, Giornata, LuogoId, Stato } from "../sim/tipi";
import { inCasa } from "../sim/case";
import { lunghezza, lungo, percorso, PORTE, posti, vicinoA, type Punto } from "./mappa";

const VELOCITA = 2.5;
const DURATA_EVENTO = 4.9;
export const RIENTRO = 5;
/** Quando lo si guida va un po' più svelto. */
export const PASSO_LIBERO = 3.6;

interface Tratto {
  t0: number;
  t1: number;
  via: Punto[];
  lung: number;
}

export interface ScenaEvento {
  t0: number;
  t1: number;
  evento: Evento;
}

export interface Figura {
  id: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** Secondi di cammino, oppure null se è fermo. */
  passo: number | null;
  azione?: Azione;
  espressione: Espressione;
  fumetto?: string;
  /** Da quanti secondi dura l'azione. */
  da: number;
  /** È dentro una casa: non si vede in strada. */
  dentro?: boolean;
}

export interface Orario {
  /** Durata di ciò che è già deciso. Al momento educativo si ferma qui. */
  durata: number;
  /** Quando arriva il momento educativo. */
  momento: number;
  completo: boolean;
  scene: ScenaEvento[];
  fineTappa: number[];
  figura: (id: string, t: number) => Figura;
  tutti: (t: number) => Figura[];
  scena: (t: number) => ScenaEvento | undefined;
  /** 0 = alba, 1 = notte. */
  luce: (t: number) => number;
}

function posizioneDi(tr: Tratto[], partenza: Punto, q: number): Punto {
  let p = partenza;
  for (const k of tr) {
    if (q < k.t0) break;
    const m = lungo(k.via, Math.min(1, (q - k.t0) / (k.t1 - k.t0)) * k.lung);
    p = [m.x, m.y];
  }
  return p;
}

export const portaDi = (s: Stato, id: string): Punto => {
  const i = s.compagni.findIndex((c) => c.id === id);
  return PORTE[i % PORTE.length]!;
};
export const CASA_MIA = posti("casa")[0]!;

export function creaOrario(s: Stato, g: Giornata | null): Orario {
  const tratti: Record<string, Tratto[]> = {};
  const umore = s.umore.tipo;
  const ids = ["io", ...s.compagni.map((c) => c.id)];
  const partenza = (id: string) => (id === "io" ? CASA_MIA : portaDi(s, id));
  for (const id of ids) tratti[id] = [];
  const dove: Record<string, Punto> = Object.fromEntries(ids.map((id) => [id, partenza(id)]));
  const scene: ScenaEvento[] = [];
  const fineTappa: number[] = [];
  let t = 0;
  const muovi = (id: string, a: Punto, t0: number, massimo: number) => {
    const da = dove[id]!;
    if (Math.hypot(a[0] - da[0], a[1] - da[1]) < 0.05) return t0;
    const via = percorso(da, a);
    const lung = lunghezza(via);
    const t1 = t0 + Math.min(massimo, Math.max(1.2, lung / VELOCITA));
    tratti[id]!.push({ t0, t1, via, lung });
    dove[id] = a;
    return t1;
  };

  /** Dove va un compagno in una tappa: "casa" è la porta di chi lo ospita. */
  const case_ = (i: number) => {
    const p = inCasa(s, g!.programma, i);
    return Object.fromEntries(Object.entries(p).flatMap(([padrone, dentro]) => dentro.map((x) => [x, padrone])));
  };
  const chiusi: { id: string; t0: number; t1: number }[] = [];
  const entra = (id: string, padrone: string, t0: number) => {
    const a = muovi(id, portaDi(s, padrone), t0, 5);
    chiusi.push({ id, t0: a, t1: Infinity });
  };
  const esce = (id: string, q: number) => {
    const x = chiusi.filter((k) => k.id === id).at(-1);
    if (x && x.t1 === Infinity) x.t1 = q;
  };
  const lib = g?.libera;
  const tappe = lib ? [] : g?.tappe ?? [];
  if (lib) {
    for (const m of lib.mosse) {
      const via = percorso(m.da, m.a), lung = lunghezza(via);
      if (lung > 0.05) tratti.io!.push({ t0: m.t0, t1: m.t0 + lung / PASSO_LIBERO, via, lung });
      dove.io = m.a;
    }
    for (let i = 0; i <= Math.min(3, lib.inizi.length); i++) {
      const da = i ? fineTappa[i - 1]! : 0, ospitati = case_(i), occupati: Partial<Record<LuogoId, number>> = {};
      for (const c of s.compagni) {
        esce(c.id, da);
        const l = g!.programma[c.id]![i]!, ritardo = (hash(c.id, i, s.giorno) % 10) / 10;
        if (l === "casa") {
          entra(c.id, ospitati[c.id] ?? c.id, da + ritardo);
          continue;
        }
        const n = (occupati[l] = (occupati[l] ?? 0) + 1), p = posti(l);
        muovi(c.id, p[Math.min(n, p.length - 1)]!, da + ritardo, 9);
      }
      const inizio = lib.inizi[i];
      if (inizio === undefined) break;
      const eventi = g!.eventi.filter((e) => e.slot === i);
      let q = inizio + 0.3;
      const qui = posizioneDi(tratti.io!, partenza("io"), inizio);
      // Chi partecipa si avvicina, a meno che la scena non sia dentro casa sua.
      const vicini = [...new Set(eventi.flatMap((e) => (e.visita ? [] : e.altri)))];
      vicini.forEach((id, k) => {
        esce(id, inizio);
        const da = posizioneDi(tratti[id]!, partenza(id), inizio);
        tratti[id] = tratti[id]!.filter((x) => x.t0 < inizio).map((x) => (x.t1 > inizio ? { ...x, t1: inizio, via: [x.via[0]!, da], lung: lunghezza([x.via[0]!, da]) } : x));
        dove[id] = da;
        q = Math.max(q, muovi(id, vicinoA([qui[0] + 1 - k * 0.4, qui[1] - 0.6 + k]), inizio, 1.6) + 0.1);
      });
      for (const evento of eventi) {
        scene.push({ t0: q, t1: q + DURATA_EVENTO, evento });
        q += DURATA_EVENTO + 0.3;
      }
      fineTappa.push(q);
    }
    t = fineTappa.at(-1) ?? 0;
    if (lib.rientro !== null) {
      t = lib.rientro;
      for (const c of s.compagni) {
        esce(c.id, t);
        muovi(c.id, portaDi(s, c.id), t, RIENTRO - 1);
      }
      t = Math.max(t + RIENTRO, ...tratti.io!.map((x) => x.t1)) + 0.5;
    }
  }
  tappe.forEach((luogo, i) => {
    const arrivo = muovi("io", posti(luogo)[0]!, t, 9.5);
    // Il posto accanto al protagonista tocca a chi è coinvolto negli eventi di questa tappa.
    const eventi = g!.eventi.filter((e) => e.slot === i);
    const coinvolti = [...new Set(eventi.flatMap((e) => e.altri))];
    const occupati: Partial<Record<LuogoId, number>> = {};
    const ordine = [...s.compagni].sort((a, b) => Number(coinvolti.includes(b.id)) - Number(coinvolti.includes(a.id)));
    const ospitati = case_(i);
    for (const c of ordine) {
      esce(c.id, t);
      // Chi passa a trovarlo a casa o lo invita compare lì, anche se il suo giro era un altro.
      const l = coinvolti.includes(c.id) ? luogo : g!.programma[c.id]![i]!;
      if (l === "casa" && !coinvolti.includes(c.id)) {
        entra(c.id, ospitati[c.id] ?? c.id, t + (hash(c.id, i, s.giorno) % 10) / 10);
        continue;
      }
      const n = (occupati[l] = (occupati[l] ?? 0) + 1);
      const p = posti(l);
      const ritardo = (hash(c.id, i, s.giorno) % 10) / 10;
      muovi(c.id, p[Math.min(n, p.length - 1)]!, t + ritardo, Math.max(1.5, (coinvolti.includes(c.id) ? arrivo - t : 11) - ritardo));
    }
    t = arrivo + 0.4;
    for (const evento of eventi) {
      scene.push({ t0: t, t1: t + DURATA_EVENTO, evento });
      t += DURATA_EVENTO + 0.3;
    }
    fineTappa.push(t);
  });
  const completo = lib ? lib.rientro !== null : tappe.length === 4;
  if (completo && !lib) {
    muovi("io", CASA_MIA, t, RIENTRO);
    for (const c of s.compagni) esce(c.id, t);
    for (const c of s.compagni) muovi(c.id, portaDi(s, c.id), t + (hash(c.id, "sera") % 10) / 10, RIENTRO - 1);
    t += RIENTRO + 0.5;
  }
  const durata = t;
  const momento = g ? (fineTappa[g.tappaMomento] ?? durata) : 0;

  const scena = (q: number) => scene.find((x) => q >= x.t0 && q < x.t1);
  const figura = (id: string, q: number): Figura => {
    const tr = tratti[id] ?? [];
    let p = partenza(id);
    let dx = 0, dy = 1, passo: number | null = null, arrivato = 0;
    for (const k of tr) {
      if (q < k.t0) break;
      const f = Math.min(1, (q - k.t0) / (k.t1 - k.t0));
      const m = lungo(k.via, f * k.lung);
      p = [m.x, m.y];
      dx = m.dx;
      dy = m.dy;
      arrivato = k.t1;
      passo = f < 1 ? f * k.lung : null;
    }
    const base: Figura = { id, x: p[0], y: p[1], dx, dy, passo, espressione: id === "io" ? umore : "neutro", da: q - arrivato, dentro: chiusi.some((k) => k.id === id && q >= k.t0 && q < k.t1) };
    const sc = scena(q);
    if (sc && (id === "io" || sc.evento.altri.includes(id))) {
      const e = sc.evento;
      base.dentro = false;
      base.da = q - sc.t0;
      base.azione = e.azione;
      if (id === "io") {
        base.espressione = e.espressione;
        if (base.da > 0.5) base.fumetto = e.dice;
      } else base.espressione = reazione(e);
      if (e.altri.length) {
        // Si guardano in faccia.
        const altro = figuraFerma(id === "io" ? e.altri[0]! : "io", q);
        base.dx = altro[0] - base.x;
        base.dy = altro[1] - base.y;
      } else {
        base.dx = 0;
        base.dy = 1;
      }
    } else if (passo === null) {
      base.dx = hash(id, Math.floor(q / 6)) % 2 ? 1 : -1;
      base.dy = 1;
      // Ogni tanto un compagno commenta quando il mio pelosetto gli passa vicino.
      if (id !== "io" && g) {
        const io = figuraFerma("io", q);
        const vicino = Math.hypot(io[0] - p[0], io[1] - p[1]) < 3.2;
        const finestra = Math.floor(q / 4);
        if (vicino && q % 4 < 2.4 && hash(id, finestra, s.giorno) % 3 === 0) {
          const r = s.relazioni[id];
          const frasi = FUMETTI_CITTA[r ? statoRelazione(r) : "ignoto"];
          base.fumetto = frasi[hash(id, finestra) % frasi.length];
        }
      }
    }
    return base;
  };
  const figuraFerma = (id: string, q: number): Punto => {
    let p = partenza(id);
    for (const k of tratti[id] ?? []) {
      if (q < k.t0) break;
      const m = lungo(k.via, Math.min(1, (q - k.t0) / (k.t1 - k.t0)) * k.lung);
      p = [m.x, m.y];
    }
    return p;
  };
  // La giornata intera dura circa così: serve a far scendere la sera anche quando non è ancora tutta decisa.
  const PREVISTA = 74;
  const luce = (q: number) => {
    if (!g) return 0;
    if (lib) {
      // La luce segue le cose fatte, non l'orologio: si può girare quanto si vuole.
      const fatte = fineTappa.filter((x) => q >= x).length, da = fatte ? fineTappa[fatte - 1]! : 0;
      const base = Math.max(0, fatte - 1) * 0.2 * Math.min(1, fatte) + (fatte ? 0.2 * Math.min(1, (q - da) / 6) : Math.min(0.1, q / 200));
      if (lib.rientro === null || q < lib.rientro) return Math.min(0.8, Math.max(base, fatte ? 0.1 : 0));
      const k = (q - lib.rientro) / Math.max(1, durata - lib.rientro), inizio = Math.min(0.8, Math.max(base, 0.1));
      return Math.min(1, inizio + (1 - inizio) * k);
    }
    if (q <= momento || !completo) return Math.min(0.8, q / PREVISTA);
    const da = Math.min(0.8, momento / PREVISTA);
    return Math.min(1, da + (1 - da) * ((q - momento) / (durata - momento)));
  };
  return { durata, momento, completo, scene, fineTappa, figura, tutti: (q) => ids.map((id) => figura(id, q)), scena, luce };
}

function reazione(e: Evento): Espressione {
  if (e.tipo === "litigio") return e.azione === "solo" ? "triste" : "arrabbiato";
  if (e.tipo === "disastro") return "imbarazzato";
  return "felice";
}
