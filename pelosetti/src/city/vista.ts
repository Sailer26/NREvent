import type { DNA } from "../pet/dna";
import type { Stato } from "../sim/tipi";
import type { Orario } from "./orario";

/** Il pelosetto di un altro giocatore, dove si trova adesso. */
export interface Remoto {
  id: string;
  nome: string;
  dna: DNA;
  fase: number;
  indossa: readonly string[];
  x: number;
  y: number;
  dx: number;
  dy: number;
  passo: number | null;
  dice: string | null;
}
export type Tocco = { tipo: "luogo" | "compagno" | "giocatore"; id: string } | { tipo: "casetta"; n: number } | { tipo: "punto"; x: number; y: number };

/** Ciò che l'interfaccia chiede alla città, qualunque sia il motore grafico. */
export interface Vista {
  aggiorna(s: Stato, o: Orario, tempo: number, dt: number): void;
  /** Centra il pelosetto e ricomincia a seguirlo. */
  trova(subito?: boolean): void;
  zoom(k: number): void;
  /** Pixel coperti in basso da un pannello. */
  margine(px: number): void;
  /** Vestiti o casa sono cambiati. */
  rinfresca(): void;
  /** Gli altri giocatori in strada, e cosa dico io con un gesto. */
  altri(l: readonly Remoto[], mio: string | null): void;
  /** Segna dove sta andando, quando lo si guida. */
  meta(p: readonly [number, number] | null): void;
  distruggi(): void;
  onTocca: (c: Tocco) => void;
}
