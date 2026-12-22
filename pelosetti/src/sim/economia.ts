import { CASE, MOBILI, VESTITI } from "../data/negozio";
import { specialeOggi } from "./speciali";
import type { Stato } from "./tipi";

/** La reputazione cambia i prezzi al massimo del 15%, in meglio o in peggio. */
export const fattorePrezzo = (reputazione: number) => 1 - ((reputazione - 50) / 50) * 0.15;
export const prezzo = (s: Stato, base: number) => Math.max(1, Math.round(base * fattorePrezzo(s.reputazione) * (specialeOggi(s)?.sconto ?? 1)));

export function prossimaCasa(s: Stato): { livello: number; monete: number; costruzione: number; manca: "monete" | "costruzione" | null } | null {
  const livello = s.casa.livello + 1;
  const c = CASE[livello];
  if (!c) return null;
  const manca = s.io.abilita.costruzione.livello < c.costruzione ? "costruzione" : s.monete < c.monete ? "monete" : null;
  return { livello, monete: c.monete, costruzione: c.costruzione, manca };
}

export const vestito = (id: string) => VESTITI.find((v) => v.id === id);
export const mobile = (id: string) => MOBILI.find((m) => m.id === id);
