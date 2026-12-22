/** La regia automatica: dagli eventi veri di un giorno a un copione. Solo logica: stesso giorno, stesso copione. */
import type { Evento, Ricordo, TipoEvento } from "../sim/tipi";

export const LARGO = 1080;
export const ALTO = 1920;
export const FPS = 30;

export type Quadro =
  | { tipo: "apertura"; t0: number; t1: number }
  | { tipo: "scena"; t0: number; t1: number; evento: Evento; zitto: boolean }
  | { tipo: "finale"; t0: number; t1: number; evento: Evento };

export interface Copione {
  durata: number;
  quadri: Quadro[];
}

const APERTURA = 1.2;
const FINALE = 3;

/** Quanto fa ridere (o commuovere) la frase, a parità di importanza. */
const BATTUTA: Record<TipoEvento, number> = { disastro: 3, sorpresa: 3, litigio: 2, solitudine: 1.5, pace: 1, amicizia: 0.5, riuscita: 0 };

/** Tre scene: le più importanti, ma diverse tra loro per tipo, posto e azione. */
export function scegliScene(eventi: readonly Evento[]): Evento[] {
  const resto = [...eventi], prese: Evento[] = [];
  while (prese.length < 3 && resto.length) {
    const voto = (e: Evento) =>
      e.importanza - prese.filter((p) => p.tipo === e.tipo).length * 2.5 - prese.filter((p) => p.azione === e.azione).length * 3 - prese.filter((p) => p.luogo === e.luogo).length * 1.5;
    let m = 0;
    for (let i = 1; i < resto.length; i++) if (voto(resto[i]!) > voto(resto[m]!)) m = i;
    prese.push(...resto.splice(m, 1));
  }
  // Si raccontano nell'ordine in cui sono successe.
  return prese.sort((a, b) => eventi.indexOf(a) - eventi.indexOf(b));
}

export function regia(r: Ricordo): Copione {
  const scene = scegliScene(r.eventi);
  if (!scene.length) throw new Error("Un giorno senza eventi non ha video");
  const migliore = scene.reduce((a, b) => (b.importanza + BATTUTA[b.tipo] > a.importanza + BATTUTA[a.tipo] ? b : a));
  const quadri: Quadro[] = [{ tipo: "apertura", t0: 0, t1: APERTURA }];
  let t = APERTURA;
  for (const e of scene) {
    // I testi più lunghi restano un po' di più.
    const d = Math.min(5, Math.max(3.8, 2.6 + e.testo.length * 0.03)) * (scene.length < 3 ? 3 / scene.length : 1);
    const t1 = Math.round((t + Math.min(d, 7)) * FPS) / FPS;
    // La battuta migliore si tiene per il finale.
    quadri.push({ tipo: "scena", t0: t, t1, evento: e, zitto: e === migliore });
    t = t1;
  }
  quadri.push({ tipo: "finale", t0: t, t1: t + FINALE, evento: migliore });
  return { durata: t + FINALE, quadri };
}
