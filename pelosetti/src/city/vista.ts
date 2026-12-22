import type { Stato } from "../sim/tipi";
import type { Orario } from "./orario";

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
  festa?(): void;
  distruggi(): void;
  onTocca: (c: { tipo: "luogo" | "compagno"; id: string }) => void;
}
