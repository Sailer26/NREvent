/** Le storie a puntate: quando cominciano, con chi, e quanto è probabile che una scelta riesca. */
import { TRAME, type Capitolo, type Conta, type TramaDef } from "../data/storie";
import { limita, rng, scegli } from "./rng";
import { chiuso } from "./speciali";
import { ABILITA, type Abilita, type Asse, type Pelosetto, type Stato } from "./tipi";

const PRIMA_STORIA = 3;
export const N_FINALI = TRAME.length * 3;
export const defTrama = (id: string): TramaDef => TRAME.find((t) => t.id === id)!;

/** Il capitolo da giocare oggi, se c'è. Se il posto è chiuso la storia aspetta. */
export function capitoloOggi(s: Stato): { def: TramaDef; cap: Capitolo; altro: Pelosetto } | null {
  const t = s.trama;
  if (!t || t.parte > 2) return null;
  const def = defTrama(t.id), cap = def.capitoli[t.parte]!;
  const altro = s.compagni.find((c) => c.id === t.altro);
  if (!altro || chiuso(s, cap.luogo)) return null;
  return { def, cap, altro };
}

/** Al mattino: chiude la storia finita ieri e, dopo un giorno di pausa, ne comincia un'altra. */
export function preparaTrama(s: Stato): void {
  if (s.trama && (s.trama.parte > 2 || !s.compagni.some((c) => c.id === s.trama!.altro))) s.trama = null;
  if (s.trama) {
    s.trama.scelta = null;
    return;
  }
  const ultima = s.trameFatte.at(-1);
  if (s.giorno < PRIMA_STORIA || (ultima && s.giorno - ultima.giorno < 2)) return;
  const r = rng(s.seme, s.giorno, "trama");
  const volte = (t: TramaDef) => s.trameFatte.filter((x) => x.id === t.id).length;
  // Prima quelle mai viste; poi si ricomincia, evitando l'ultima.
  const min = Math.min(...TRAME.map(volte));
  const pronte = TRAME.filter((t) => volte(t) === min && t.id !== ultima?.id);
  const def = scegli(r, pronte.length ? pronte : TRAME);
  const noti = s.compagni.filter((c) => !c.visitatore);
  const punti = (c: Pelosetto) => s.relazioni[c.id]!.punti;
  const ordine = [...noti].sort((a, b) => (def.cast === "rivale" ? punti(a) - punti(b) : punti(b) - punti(a)));
  const altro = def.cast === "chiunque" ? scegli(r, noti) : scegli(r, ordine.slice(0, 3));
  s.trama = { id: def.id, altro: altro.id, parte: 0, somma: 0, scelta: null };
}

export function scegliTrama(s: Stato, scelta: number): void {
  if (s.fase !== "mattina" || !capitoloOggi(s) || (scelta !== 0 && scelta !== 1)) throw new Error("Scelta non disponibile");
  s.trama!.scelta = scelta;
}

const eAbilita = (c: Conta): c is Abilita => (ABILITA as readonly string[]).includes(c);
export function leggiConta(c: Conta): { abilita: Abilita } | { asse: Asse; alto: boolean } {
  if (eAbilita(c)) return { abilita: c };
  return c.startsWith("-") ? { asse: c.slice(1) as Asse, alto: false } : { asse: c as Asse, alto: true };
}
/** Da 20 a 92: il carattere che gli hai insegnato apre strade diverse. */
export function probabilitaTrama(p: Pelosetto, conta: Conta): number {
  const c = leggiConta(conta);
  if ("abilita" in c) return limita(38 + p.abilita[c.abilita].livello * 11 + (p.talenti.includes(c.abilita) ? 8 : 0), 20, 92);
  const v = p.carattere[c.asse];
  return limita(58 + ((c.alto ? v : 100 - v) - 50) * 1.1, 20, 92);
}
/** Con quale finale si chiude: 0 e 1 premiano la coerenza, 2 è quello storto. */
export const qualeFinale = (somma: number): 0 | 1 | 2 => (somma >= 2 ? 0 : somma <= -2 ? 1 : 2);
