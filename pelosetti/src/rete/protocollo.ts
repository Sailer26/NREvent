/** Il linguaggio comune tra gioco e server. Chi riceve controlla sempre: niente è dato per buono. */
import { CASE, VESTITI } from "../data/negozio";
import type { Porta } from "../data/visite";
import { leggiCodice } from "../save/codice";
import { mobile } from "../sim/economia";
import type { Arredo } from "../sim/tipi";

export const GESTI = ["ciao", "risata", "cuore", "ballo", "vieni", "scusa"] as const;
export type Gesto = (typeof GESTI)[number];

export interface CasaOnline {
  livello: number;
  arredi: Arredo[];
  porta: Porta;
}
/** Ciò che gli altri vedono di un giocatore: il suo pelosetto e la sua casa. Nient'altro. */
export interface Profilo {
  /** Codice amico: aspetto, nome, carattere e abilità. */
  codice: string;
  giorno: number;
  indossa: string[];
  casa: CasaOnline;
}
export interface Posizione {
  x: number;
  y: number;
  /** È a casa sua: in strada non si vede. */
  dentro: boolean;
}
export interface Giocatore extends Profilo, Posizione {
  id: string;
  online: boolean;
}
export type EsitoPorta = "entra" | "no" | "chiusa" | "piena" | "assente" | "scaduto" | "aspetta" | "impossibile";
export interface Visita {
  da: string;
  nome: string;
  esito: "entrato" | "assente";
  quando: string;
}
export interface Stanza {
  padrone: string;
  dentro: { id: string; x: number; y: number }[];
}

export type DaClient =
  | ({ t: "ciao"; chiave: string } & Profilo & Posizione)
  | ({ t: "profilo" } & Profilo)
  | ({ t: "pos" } & Posizione)
  | { t: "gesto"; g: Gesto }
  | { t: "suona" | "blocca"; a: string }
  | { t: "rispondi"; a: string; si: boolean }
  | { t: "cella"; x: number; y: number }
  | { t: "smetti" | "esci" | "raggiungi" | "letto" };

export type DaServer =
  | { t: "benvenuto"; id: string; giocatori: Giocatore[]; visite: Visita[] }
  | { t: "giocatore"; g: Giocatore }
  | { t: "parte" | "via" | "smette"; id: string }
  | { t: "pos"; p: [id: string, x: number, y: number, dentro: 0 | 1][] }
  | { t: "gesto"; da: string; g: Gesto; stanza: boolean }
  | { t: "suonano"; da: string; secondi: number }
  | { t: "porta"; a: string; esito: EsitoPorta }
  | { t: "stanza"; s: Stanza | null; perche?: "padrone" }
  | { t: "visita"; v: Visita };

/** Chiusure volute dal server: il gioco non riprova da solo. */
export const CHIUSO = { chiave: 4001, altrove: 4002, troppi: 4003 } as const;
export const ATTESA_PORTA = 25;

const ogg = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const intero = (x: unknown, a: number, b: number): x is number => Number.isInteger(x) && (x as number) >= a && (x as number) <= b;
const uuid = (x: unknown): x is string => typeof x === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x);

export function leggiCasa(x: unknown): CasaOnline | null {
  if (!ogg(x) || !intero(x.livello, 0, CASE.length - 1) || !["aperta", "campanello", "chiusa"].includes(x.porta as string) || !Array.isArray(x.arredi) || x.arredi.length > 64) return null;
  const L = CASE[x.livello]!.lato, prese = new Set<string>(), arredi: Arredo[] = [];
  for (const [uid, a] of x.arredi.entries()) {
    const m = ogg(a) && typeof a.tipo === "string" ? mobile(a.tipo) : undefined;
    if (!m || !ogg(a) || !intero(a.x, 0, L - m.w) || !intero(a.y, 0, L - m.d)) return null;
    // Due mobili non stanno nella stessa casella, a meno che uno non sia un tappeto.
    for (let i = 0; i < m.w; i++) for (let j = 0; j < m.d; j++) {
      const k = `${m.piatto ? "p" : ""}${a.x + i},${a.y + j}`;
      if (prese.has(k)) return null;
      prese.add(k);
    }
    arredi.push({ uid, tipo: m.id, x: a.x, y: a.y });
  }
  return { livello: x.livello, porta: x.porta as Porta, arredi };
}
export function leggiProfilo(x: unknown): Profilo | null {
  if (!ogg(x) || typeof x.codice !== "string" || x.codice.length > 1500 || !leggiCodice(x.codice).ok || !intero(x.giorno, 1, 1e6)) return null;
  const casa = leggiCasa(x.casa);
  if (!casa || !Array.isArray(x.indossa) || x.indossa.length > 8 || !x.indossa.every((v) => VESTITI.some((k) => k.id === v))) return null;
  return { codice: x.codice, giorno: x.giorno, indossa: [...new Set(x.indossa as string[])], casa };
}
const leggiPos = (x: Record<string, unknown>): Posizione | null => {
  const ok = (v: unknown): v is number => typeof v === "number" && v >= -1 && v <= 26;
  return ok(x.x) && ok(x.y) && typeof x.dentro === "boolean" ? { x: Math.round(x.x * 100) / 100, y: Math.round(x.y * 100) / 100, dentro: x.dentro } : null;
};

export function leggiMessaggio(testo: string): DaClient | null {
  let x: unknown;
  try {
    x = JSON.parse(testo);
  } catch {
    return null;
  }
  if (!ogg(x)) return null;
  switch (x.t) {
    case "ciao": {
      const p = leggiProfilo(x), q = leggiPos(x);
      return p && q && typeof x.chiave === "string" && x.chiave.length === 64 ? { ...q, ...p, t: "ciao", chiave: x.chiave } : null;
    }
    case "profilo": {
      const p = leggiProfilo(x);
      return p && { t: "profilo", ...p };
    }
    case "pos": {
      const q = leggiPos(x);
      return q && { t: "pos", ...q };
    }
    case "gesto": return GESTI.includes(x.g as Gesto) ? { t: "gesto", g: x.g as Gesto } : null;
    case "suona": case "blocca": return uuid(x.a) ? { t: x.t, a: x.a } : null;
    case "rispondi": return uuid(x.a) && typeof x.si === "boolean" ? { t: "rispondi", a: x.a, si: x.si } : null;
    case "cella": return intero(x.x, 0, 9) && intero(x.y, 0, 9) ? { t: "cella", x: x.x, y: x.y } : null;
    case "smetti": case "esci": case "raggiungi": case "letto": return { t: x.t };
    default: return null;
  }
}
