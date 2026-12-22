import { AGGETTIVI, INDIZI, NOME_TRATTO } from "../data/testi";
import { intero, limita, mescola, scegli, type Rng } from "./rng";
import { ABILITA, ASSI, TRATTI, type Abilita, type Asse, type Carattere, type Tratto } from "./tipi";

export interface Indole {
  carattere: Carattere;
  tratti: Tratto[];
  talenti: Abilita[];
  difficili: Abilita[];
  indizio: string;
  /** L'asse da cui nasce l'indizio, e da che parte pende. */
  spicca: { asse: Asse; alto: boolean };
}

const OPPOSTI: [Tratto, Tratto][] = [["generoso", "geloso"], ["leale", "bugiardo"], ["romantico", "brontolone"]];
const compatibili = (a: Tratto, b: Tratto) => !OPPOSTI.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Alla nascita ogni asse vale 30-70; quello dell'indizio sta vicino a un estremo. */
export function generaIndole(r: Rng, spicca: { asse: Asse; alto: boolean } = { asse: scegli(r, ASSI), alto: r() < 0.5 }): Indole {
  const carattere = {} as Carattere;
  for (const a of ASSI) carattere[a] = intero(r, 36, 64);
  carattere[spicca.asse] = spicca.alto ? intero(r, 65, 70) : intero(r, 30, 35);
  const t = mescola(r, TRATTI);
  const primo = t[0]!;
  const ab = mescola(r, ABILITA);
  return {
    carattere,
    tratti: [primo, t.slice(1).find((x) => compatibili(primo, x))!],
    talenti: ab.slice(0, 2),
    difficili: ab.slice(2, 4),
    indizio: scegli(r, INDIZI[spicca.asse][spicca.alto ? 1 : 0]),
    spicca,
  };
}

/** Oltre 80 o sotto 20 il cambiamento si dimezza. Restituisce il nuovo valore. */
export function spostaAsse(valore: number, delta: number): number {
  const d = valore > 80 || valore < 20 ? delta / 2 : delta;
  return limita(Math.round((valore + d) * 10) / 10, 0, 100);
}

/** Per esempio: "Curioso, gentile e un po' permaloso". */
export function descrivi(c: Carattere, tratti: Tratto[]): string {
  const assi = [...ASSI].sort((a, b) => Math.abs(c[b] - 50) - Math.abs(c[a] - 50)).slice(0, 2);
  const parole = assi.map((a) => {
    const forza = Math.abs(c[a] - 50);
    const agg = AGGETTIVI[a][c[a] >= 50 ? 1 : 0];
    return forza >= 28 ? `molto ${agg}` : forza < 9 ? `appena ${agg}` : agg;
  });
  const frase = `${parole.join(", ")} e un po' ${NOME_TRATTO[tratti[0]!]}`;
  return frase[0]!.toUpperCase() + frase.slice(1);
}
