import { TRAME } from "../data/storie";
import { validaDNA } from "../pet/dna";
import { problemi } from "../sim/limiti";
import { pulisciNome, VERSIONE } from "../sim/partita";
import type { Stato } from "../sim/tipi";

export interface Salvataggio {
  schema: number;
  stato: Stato;
  /** Com'era tutto al mattino: durante il giorno i pannelli mostrano questo, senza anticipare la sera. */
  prima: Stato | null;
  /** Secondi trascorsi nella giornata in corso. */
  tempo: number;
  audio: { effetti: boolean; musica: boolean };
}

type Grezzo = Record<string, unknown>;

/** Ogni passo porta un salvataggio dallo schema N allo schema N+1. */
const MIGRAZIONI: Record<number, (s: Grezzo) => Grezzo> = {
  // Lo schema 0 (prove interne) non aveva la storia del carattere, il tutorial e la musica separata dagli effetti.
  0: (s) => {
    const stato = s.stato as Grezzo;
    return {
      ...s,
      schema: 1,
      prima: s.prima ?? null,
      audio: typeof s.audio === "boolean" ? { effetti: s.audio, musica: s.audio } : (s.audio ?? { effetti: true, musica: true }),
      stato: { storia: [], tutorial: 99, ...stato, versione: 1 },
    };
  },
  // Lo schema 1 non aveva storie, visite e porta di casa. Vale anche per la copia del mattino.
  1: (s) => {
    const agg = (x: unknown) => (x ? {
      trama: null, trameFatte: [], finali: [], visite: {}, ...(x as Grezzo), versione: 2,
      casa: { porta: "campanello", ospiti: [], suona: null, ...((x as Grezzo).casa as Grezzo) },
    } : null);
    return { ...s, schema: 2, stato: agg(s.stato), prima: agg(s.prima) };
  },
};

export class SalvataggioNonValido extends Error {}

/** Controlla e aggiorna un salvataggio letto da disco o importato. */
export function apri(x: unknown): Salvataggio {
  if (typeof x !== "object" || !x || !("stato" in x)) throw new SalvataggioNonValido("Questo file non è un salvataggio di Pelosetti.");
  let s = x as Grezzo;
  let schema = typeof s.schema === "number" ? s.schema : 0;
  if (schema > VERSIONE) throw new SalvataggioNonValido("Questo salvataggio viene da una versione più nuova del gioco.");
  while (schema < VERSIONE) {
    const m = MIGRAZIONI[schema];
    if (!m) throw new SalvataggioNonValido("Questo salvataggio è troppo vecchio.");
    s = m(s);
    schema++;
  }
  const v = s as unknown as Salvataggio;
  let guai: string[];
  try {
    const st = v.stato;
    for (const p of [st.io, ...st.compagni]) {
      if (!validaDNA(p.dna) || !pulisciNome(p.nome)) throw new Error("pelosetto");
      if (!st.relazioni[p.id] && p !== st.io) throw new Error("relazioni");
    }
    if (!["mattina", "libera", "momento", "sera"].includes(st.fase) || (st.fase !== "mattina" && !st.giornata) || (st.fase === "libera" && !st.giornata!.libera) || !["aperta", "campanello", "chiusa"].includes(st.casa.porta) || !Array.isArray(st.casa.ospiti) || typeof st.visite !== "object" || !(st.giorno >= 1) || !Array.isArray(st.ricordi) || st.obiettivi.length !== 3 ||
      !Array.isArray(st.trameFatte) || !Array.isArray(st.finali) || (st.trama && (!TRAME.some((t) => t.id === st.trama!.id) || !Number.isFinite(st.trama.somma)))) throw new Error("fase");
    guai = problemi(st);
  } catch {
    throw new SalvataggioNonValido("Il salvataggio è rovinato e non si può aprire.");
  }
  if (guai.length) throw new SalvataggioNonValido("Il salvataggio contiene valori non validi.");
  if (!Number.isFinite(v.tempo) || v.tempo < 0) v.tempo = 0;
  return v;
}

const DB = "pelosetti", TAVOLA = "partite", CHIAVE = "corrente";

export class Archivio {
  private db: IDBDatabase | null = null;
  private coda: Promise<unknown> = Promise.resolve();
  disponibile = false;

  async avvia(): Promise<boolean> {
    try {
      this.db = await new Promise<IDBDatabase>((ok, no) => {
        const r = indexedDB.open(DB, 1);
        const scade = setTimeout(() => no(new Error("tempo scaduto")), 4000);
        r.onupgradeneeded = () => {
          if (!r.result.objectStoreNames.contains(TAVOLA)) r.result.createObjectStore(TAVOLA);
        };
        r.onsuccess = () => {
          clearTimeout(scade);
          ok(r.result);
        };
        r.onerror = () => no(r.error);
      });
      this.db.onversionchange = () => this.db?.close();
      this.disponibile = true;
    } catch {
      this.disponibile = false;
    }
    return this.disponibile;
  }

  private op<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    return new Promise((ok, no) => {
      const tx = this.db!.transaction(TAVOLA, modo);
      const r = f(tx.objectStore(TAVOLA));
      tx.oncomplete = () => ok(r.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  }

  leggi(): Promise<unknown> {
    return this.db ? this.op("readonly", (s) => s.get(CHIAVE)) : Promise.resolve(undefined);
  }

  /** Salva una copia. Le scritture vanno in coda; se una fallisce lo dice. */
  scrivi(s: Salvataggio): Promise<boolean> {
    if (!this.db) return Promise.resolve(false);
    const copia = structuredClone(s);
    const p = this.coda.then(() => this.op("readwrite", (t) => t.put(copia, CHIAVE))).then(() => true, () => (this.disponibile = false));
    this.coda = p;
    return p;
  }

  /** Mette da parte un salvataggio che non si apre, invece di perderlo. */
  async accantona(x: unknown): Promise<void> {
    if (this.db) await this.op("readwrite", (t) => t.put(x, "rovinato"));
  }

  async cancella(): Promise<void> {
    if (!this.db) return;
    await this.coda;
    await this.op("readwrite", (s) => s.delete(CHIAVE));
  }
}
