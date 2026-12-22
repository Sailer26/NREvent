import type { DNA } from "../pet/dna";

export const ASSI = ["socievole", "gentile", "diligente", "curioso", "sereno"] as const;
export type Asse = (typeof ASSI)[number];
export type Carattere = Record<Asse, number>;

export const TRATTI = [
  "geloso", "permaloso", "generoso", "competitivo", "distratto", "testardo",
  "romantico", "brontolone", "bugiardo", "leale", "vanitoso", "goloso",
] as const;
export type Tratto = (typeof TRATTI)[number];

export const ABILITA = ["studio", "cucina", "costruzione", "orto", "musica", "sport"] as const;
export type Abilita = (typeof ABILITA)[number];

export const LUOGHI = [
  "scuola", "ristorante", "officina", "orto", "teatro", "campo", "supermercato", "piazza", "casa",
] as const;
export type LuogoId = (typeof LUOGHI)[number];

export const ESPRESSIONI = [
  "neutro", "felice", "triste", "arrabbiato", "spaventato", "imbarazzato", "orgoglioso", "assonnato",
] as const;
export type Espressione = (typeof ESPRESSIONI)[number];

export type TipoEvento =
  | "riuscita" | "disastro" | "amicizia" | "litigio" | "solitudine" | "pace" | "sorpresa";

export type Azione =
  | "studiare" | "cucinare" | "bruciare" | "costruire" | "crollo" | "piantare" | "suonare" | "correre"
  | "cadere" | "esultare" | "salutare" | "litigare" | "abbracciare" | "regalare" | "solo" | "dormire"
  | "lavorare" | "ballare" | "sorpresa" | "parlare";

export interface StatoAbilita {
  livello: number;
  exp: number;
  /** Un amico più bravo gliel'ha insegnata: sblocca i livelli oltre il 5 nelle abilità difficili. */
  insegnata: boolean;
}

export interface Pelosetto {
  id: string;
  nome: string;
  dna: DNA;
  carattere: Carattere;
  tratti: Tratto[];
  abilita: Record<Abilita, StatoAbilita>;
  talenti: Abilita[];
  difficili: Abilita[];
  visitatore?: boolean;
}

export interface Umore {
  tipo: Espressione;
  /** Da -100 a 100. */
  valore: number;
  /** Giorni che restano, oggi compreso. */
  giorni: number;
  perche: string;
}

export interface Episodio {
  giorno: number;
  testo: string;
  delta: number;
}

export interface Relazione {
  punti: number;
  incontrato: boolean;
  oggi: number;
  motivo: string;
  episodi: Episodio[];
  ultimoContatto: number;
  ultimoLitigio: number;
}

export interface Cambiamento {
  tipo: "carattere" | "abilita" | "relazione" | "monete" | "reputazione" | "umore" | "opera" | "casa";
  /** Asse, abilità o id del compagno. */
  chi?: string;
  da: number;
  a: number;
  perche: string;
  /** Tappa in cui è successo; 9 = sera. Serve a non svelare il futuro mentre la giornata scorre. */
  slot: number;
}

export interface Evento {
  id: string;
  slot: number;
  luogo: LuogoId;
  tipo: TipoEvento;
  testo: string;
  dice: string;
  azione: Azione;
  espressione: Espressione;
  altri: string[];
  importanza: number;
  abilita?: Abilita;
  obiettivo?: boolean;
  /** Fa parte della storia a puntate. */
  storia?: boolean;
  /** Successo in casa di un compagno: il suo id e la casetta. */
  visita?: { id: string; casetta: number };
}

export type Prova =
  | { tipo: "abilita"; abilita: Abilita }
  | { tipo: "lavoro" }
  | { tipo: "asse"; asse: Asse; azione: Azione }
  | { tipo: "incontro"; asse: Asse; esito: "amicizia" | "pace" | "regalo" | "lezione"; azione: Azione }
  | { tipo: "riposo" };

export interface Obiettivo {
  id: string;
  testo: string;
  motivo: string;
  luogo: LuogoId;
  prova: Prova;
  altro?: string;
  premio: number;
}

export interface RispostaMomento {
  testo: string;
  reazione: string;
  asse: Asse;
  /** Da -5 a -2 oppure da 2 a 5. */
  delta: number;
  umore: number;
  relazione?: number;
  reputazione?: number;
  monete?: number;
  energia?: number;
  stile: "dolce" | "severo" | "libero";
}

export interface Momento {
  id: string;
  eventoId: string;
  domanda: string;
  risposte: RispostaMomento[];
  scelta?: number;
  esito?: string;
}

/** Dove si trova ogni compagno in ognuna delle 4 tappe. */
export type Programma = Record<string, LuogoId[]>;

export interface Giornata {
  giorno: number;
  obiettivo: Obiettivo;
  riuscito: boolean;
  tappe: LuogoId[];
  programma: Programma;
  eventi: Evento[];
  momento: Momento | null;
  /** Indice della tappa dopo la quale arriva il momento educativo. */
  tappaMomento: number;
  cambiamenti: Cambiamento[];
  /** Giornata libera: il giocatore lo guida per la città. */
  libera?: {
    /** Ultimi spostamenti: partenza, arrivo e secondo d'inizio. */
    mosse: { da: [number, number]; a: [number, number]; t0: number }[];
    /** Secondo in cui comincia il racconto di ogni tappa. */
    inizi: number[];
    /** Ha scelto di tornare a casa. */
    fine: boolean;
    rientro: number | null;
  };
  /** Cosa è successo oggi nella storia a puntate. */
  storia?: { id: string; altro: string; parte: number; scelta: number; riuscita: boolean; testo: string; finale?: number; nuovo?: boolean };
}

/** La storia in corso. "somma" decide il finale. */
export interface Trama {
  id: string;
  altro: string;
  parte: number;
  somma: number;
  scelta: number | null;
}

export type Fase = "mattina" | "libera" | "momento" | "sera";

export interface Attore {
  id: string;
  nome: string;
  dna: DNA;
}

/** Tutto quello che serve per rivedere il video di un giorno: eventi, non file. */
export interface Ricordo {
  giorno: number;
  seme: number;
  eventi: Evento[];
  attori: Attore[];
  indossa: string[];
  casa: number;
  fase: number;
  tema: string;
  /** Giorno speciale di quel giorno. */
  speciale?: string;
  /** Titolo della puntata, se c'era. */
  puntata?: string;
}

export interface Opera {
  id: string;
  nome: string;
  abilita: Abilita;
  livello: number;
  giorno: number;
  valore: number;
  stato: "tenuta" | "regalata" | "venduta";
}

export interface Arredo {
  uid: number;
  tipo: string;
  x: number;
  y: number;
}

export interface Stato {
  versione: number;
  seme: number;
  giorno: number;
  fase: Fase;
  io: Pelosetto;
  umore: Umore;
  energia: number;
  monete: number;
  reputazione: number;
  casa: {
    livello: number; arredi: Arredo[]; magazzino: string[]; prossimoUid: number;
    porta: "aperta" | "campanello" | "chiusa";
    /** Chi è a casa mia stasera. */
    ospiti: string[];
    /** Chi sta suonando e aspetta una risposta. */
    suona: string | null;
  };
  /** Ultima volta che ha suonato a ogni compagno. */
  visite: Record<string, { giorno: number; risposta: "entra" | "rifiuta" | "chiusa"; fatta: boolean }>;
  guardaroba: string[];
  indossa: string[];
  compagni: Pelosetto[];
  relazioni: Record<string, Relazione>;
  obiettivi: Obiettivo[];
  giornata: Giornata | null;
  ricordi: Ricordo[];
  opere: Opera[];
  /** Giorno in cui un testo è stato usato l'ultima volta. */
  usati: Record<string, number>;
  /** Storia dei cambiamenti di carattere, la più recente per prima. */
  storia: (Cambiamento & { giorno: number })[];
  tutorial: number;
  trama: Trama | null;
  trameFatte: { id: string; giorno: number }[];
  /** Finali scoperti, come "calzini-0". L'ultimo dà il soprannome. */
  finali: string[];
}
