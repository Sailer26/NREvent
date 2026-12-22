/** Negozio: vestiti, accessori e mobili. Le abilità non sono in vendita. */
export type Posto = "testa" | "viso" | "collo" | "corpo" | "schiena";

export interface Vestito {
  id: string;
  nome: string;
  posto: Posto;
  prezzo: number;
  colore: string;
}

export interface Mobile {
  id: string;
  nome: string;
  prezzo: number;
  /** Ingombro in caselle. */
  w: number;
  d: number;
  /** I tappeti stanno sotto agli altri oggetti. */
  piatto?: boolean;
  /** Ci si può camminare sopra. Tutto il resto fa da barriera. */
  passa?: boolean;
  /** Livello minimo di casa. */
  casa: number;
}

export const VESTITI: Vestito[] = [
  { id: "cappellino", nome: "Cappellino a spicchi", posto: "testa", prezzo: 18, colore: "#d9483b" },
  { id: "cuffia", nome: "Cuffia col pon-pon", posto: "testa", prezzo: 22, colore: "#2f7f86" },
  { id: "paglia", nome: "Cappello di paglia", posto: "testa", prezzo: 28, colore: "#e2b252" },
  { id: "corona", nome: "Corona di cartone", posto: "testa", prezzo: 45, colore: "#f2c230" },
  { id: "occhiali", nome: "Occhiali tondi", posto: "viso", prezzo: 24, colore: "#3a2b33" },
  { id: "occhialisole", nome: "Occhiali da sole", posto: "viso", prezzo: 34, colore: "#1f2430" },
  { id: "sciarpa", nome: "Sciarpa a righe", posto: "collo", prezzo: 20, colore: "#c8413a" },
  { id: "papillon", nome: "Papillon a pois", posto: "collo", prezzo: 16, colore: "#7a3fa0" },
  { id: "campanella", nome: "Campanella", posto: "collo", prezzo: 14, colore: "#e8b83a" },
  { id: "salopette", nome: "Salopette", posto: "corpo", prezzo: 40, colore: "#3f6fb5" },
  { id: "maglia", nome: "Maglia a righe", posto: "corpo", prezzo: 32, colore: "#f4efe2" },
  { id: "impermeabile", nome: "Impermeabile giallo", posto: "corpo", prezzo: 48, colore: "#f0bf2c" },
  { id: "zainetto", nome: "Zainetto", posto: "schiena", prezzo: 26, colore: "#cf6a34" },
  { id: "mantello", nome: "Mantello eroico", posto: "schiena", prezzo: 55, colore: "#a92f4d" },
];

export const MOBILI: Mobile[] = [
  { id: "cuscino", nome: "Cuscinone", prezzo: 12, w: 1, d: 1, passa: true, casa: 0 },
  { id: "ciotola", nome: "Ciotola", prezzo: 8, w: 1, d: 1, casa: 0 },
  { id: "tappeto", nome: "Tappeto tondo", prezzo: 18, w: 2, d: 2, piatto: true, casa: 0 },
  { id: "pianta", nome: "Pianta in vaso", prezzo: 14, w: 1, d: 1, casa: 0 },
  { id: "palla", nome: "Palla", prezzo: 10, w: 1, d: 1, passa: true, casa: 0 },
  { id: "lampada", nome: "Lampada", prezzo: 22, w: 1, d: 1, casa: 0 },
  { id: "sgabello", nome: "Sgabello", prezzo: 15, w: 1, d: 1, casa: 0 },
  { id: "letto", nome: "Letto", prezzo: 45, w: 1, d: 2, casa: 1 },
  { id: "tavolo", nome: "Tavolino", prezzo: 30, w: 1, d: 1, casa: 1 },
  { id: "libreria", nome: "Libreria", prezzo: 42, w: 1, d: 1, casa: 1 },
  { id: "stuoia", nome: "Tappeto a righe", prezzo: 24, w: 2, d: 1, piatto: true, casa: 1 },
  { id: "poltrona", nome: "Poltrona", prezzo: 48, w: 1, d: 1, casa: 2 },
  { id: "stufa", nome: "Stufa", prezzo: 60, w: 1, d: 1, casa: 2 },
  { id: "baule", nome: "Baule", prezzo: 34, w: 1, d: 1, casa: 2 },
  { id: "tamburo", nome: "Tamburo", prezzo: 38, w: 1, d: 1, casa: 2 },
  { id: "divano", nome: "Divano", prezzo: 80, w: 1, d: 2, casa: 3 },
  { id: "orologio", nome: "Orologio a pendolo", prezzo: 90, w: 1, d: 1, casa: 3 },
  { id: "acquario", nome: "Acquario", prezzo: 95, w: 1, d: 1, casa: 3 },
  { id: "pianoforte", nome: "Pianoforte", prezzo: 160, w: 2, d: 1, casa: 4 },
  { id: "telescopio", nome: "Telescopio", prezzo: 130, w: 1, d: 1, casa: 4 },
];

/** "posti": quanti pelosetti ci stanno insieme, padrone compreso. */
export const CASE = [
  { monete: 0, costruzione: 0, lato: 4, posti: 2 },
  { monete: 60, costruzione: 1, lato: 5, posti: 3 },
  { monete: 130, costruzione: 2, lato: 6, posti: 4 },
  { monete: 260, costruzione: 4, lato: 7, posti: 6 },
  { monete: 480, costruzione: 5, lato: 8, posti: 8 },
];
