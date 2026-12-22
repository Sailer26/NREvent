import type { Abilita, Asse, Espressione, LuogoId, Tratto } from "../sim/tipi";

/** Testi generali del gioco: nomi, etichette, descrizioni. */

export const NOMI = [
  "Bruscolo", "Zufolo", "Pistacchio", "Gnocco", "Tarallo", "Brodino", "Cocomero", "Frittello", "Birillo", "Truciolo",
  "Ravanello", "Fagotto", "Zenzero", "Bottone", "Muschio", "Nocciolo", "Batuffo", "Sgombro", "Carciofo", "Pandoro",
  "Tappo", "Rabarbaro", "Cespuglio", "Mirtillo", "Bignè", "Calzino", "Crostino", "Lampone", "Pisolino", "Trambusto",
  "Ghirigoro", "Bofonchio", "Fischietto", "Gomitolo", "Strudel", "Tortello", "Cardo", "Ombelico", "Pompelmo", "Budino",
];

export const NOME_LUOGO: Record<LuogoId, string> = {
  scuola: "Scuola", ristorante: "Ristorante", officina: "Officina", orto: "Orto", teatro: "Teatro",
  campo: "Campo sportivo", supermercato: "Supermercato", piazza: "Piazza", casa: "Casa mia",
};

export const A_LUOGO: Record<LuogoId, string> = {
  scuola: "a scuola", ristorante: "al ristorante", officina: "in officina", orto: "all'orto", teatro: "a teatro",
  campo: "al campo sportivo", supermercato: "al supermercato", piazza: "in piazza", casa: "a casa",
};

export const INFO_LUOGO: Record<LuogoId, string> = {
  scuola: "Qui si allena Studio. La campanella è sempre troppo presto.",
  ristorante: "Qui si allena Cucina. Il cuoco ha visto cose che non racconta.",
  officina: "Qui si allena Costruzione: serve per le case più grandi.",
  orto: "Qui si allena Orto. Le lumache sono clienti abituali.",
  teatro: "Qui si allena Musica. Il sipario è un po' permaloso.",
  campo: "Qui si allena Sport. Il gelataio sta attento ai tiri.",
  supermercato: "Qui si lavora e si guadagnano monete.",
  piazza: "Qui si incontrano gli altri. La fontana ascolta tutti.",
  casa: "Qui si riposa e si recupera energia.",
};

export const NOME_ABILITA: Record<Abilita, string> = {
  studio: "Studio", cucina: "Cucina", costruzione: "Costruzione", orto: "Orto", musica: "Musica", sport: "Sport",
};

export const POLI: Record<Asse, [basso: string, alto: string]> = {
  socievole: ["Timido", "Socievole"],
  gentile: ["Scontroso", "Gentile"],
  diligente: ["Pigro", "Diligente"],
  curioso: ["Prudente", "Curioso"],
  sereno: ["Ansioso", "Sereno"],
};

/** Aggettivo con e senza attenuazione, per la descrizione a parole. */
export const AGGETTIVI: Record<Asse, [basso: string, alto: string]> = {
  socievole: ["timido", "socievole"],
  gentile: ["scontroso", "gentile"],
  diligente: ["pigro", "diligente"],
  curioso: ["prudente", "curioso"],
  sereno: ["ansioso", "sereno"],
};

export const NOME_TRATTO: Record<Tratto, string> = {
  geloso: "geloso", permaloso: "permaloso", generoso: "generoso", competitivo: "competitivo", distratto: "distratto",
  testardo: "testardo", romantico: "romantico", brontolone: "brontolone", bugiardo: "bugiardo quando ha paura",
  leale: "leale", vanitoso: "vanitoso", goloso: "goloso",
};

export const INFO_TRATTO: Record<Tratto, string> = {
  geloso: "Se un amico ride con altri, litiga più facilmente. Però agli amici tiene davvero.",
  permaloso: "Litiga un po' di più e i rimproveri gli pesano.",
  generoso: "Fa spesso regali: le amicizie crescono, le monete un po' meno.",
  competitivo: "Rende di più nello sport, ma non ama perdere.",
  distratto: "Sbaglia più spesso nello studio, però trova monete e sorprese.",
  testardo: "Quando sbaglia ci riprova subito. Fare pace gli costa.",
  romantico: "Le belle giornate con gli amici valgono di più, la solitudine pesa di più.",
  brontolone: "Litiga un po' di più e si rallegra a fatica. Però si rattrista anche meno.",
  bugiardo: "Dopo un disastro a volte dà la colpa al vento. A volte ci credono.",
  leale: "Le amicizie si raffreddano molto più lentamente.",
  vanitoso: "La fama gli arriva prima, le brutte figure gli bruciano. Adora vestirsi.",
  goloso: "Va spesso al ristorante e cucina meglio. Lascia lì qualche moneta.",
};

/** L'indizio dell'uovo: nasce dall'asse più marcato. */
export const INDIZI: Record<Asse, [basso: string[], alto: string[]]> = {
  socievole: [["Se ti avvicini, si gira dall'altra parte.", "Trema appena appena se lo guardi."], ["Rotola sempre verso gli altri due.", "Bussa da dentro. Vuole compagnia."]],
  gentile: [["Se lo tocchi, sbuffa.", "Ha spinto via l'uovo accanto."], ["Fa le fusa quando lo tocchi.", "È sempre un po' più tiepido degli altri."]],
  diligente: [["Dorme anche mentre lo scegli.", "Si è mosso una volta, ieri. Forse."], ["Dondola preciso come un orologio.", "Sta dritto e composto, da ore."]],
  curioso: [["Sta immobile finché non te ne vai.", "Si è scelto l'angolo più riparato."], ["Non sta fermo un attimo.", "Ha già una piccola crepa: sta spiando."]],
  sereno: [["Sobbalza a ogni rumore.", "Ticchetta veloce, come un cuoricino in ansia."], ["Respira piano, lentissimo.", "Russa. Un uovo che russa."]],
};

export const NOME_UMORE: Record<Espressione, string> = {
  neutro: "tranquillo", felice: "felice", triste: "triste", arrabbiato: "arrabbiato", spaventato: "spaventato",
  imbarazzato: "imbarazzato", orgoglioso: "orgoglioso", assonnato: "assonnato",
};

export const NOME_FASE = ["cucciolo", "ragazzino", "giovane", "adulto"];

export const NOME_CASA = ["Gabbietta", "Cuccia", "Capanna storta", "Casetta", "Casa con giardino"];
export const ART_CASA = ["la gabbietta", "la cuccia", "la capanna storta", "la casetta", "la casa con giardino"];
export const INFO_CASA = [
  "La porta è sempre aperta. Ci dorme lui, quando vuole.",
  "Un tetto vero. Piccolo, ma suo.",
  "Pende un po' a sinistra. Lui la trova elegante.",
  "Ha perfino una finestra che si apre.",
  "Con il giardino e la cassetta della posta. Vuota, ma promettente.",
];

export const NOME_STATO = {
  nemico: "Nemico", antipatico: "Antipatico", conoscente: "Conoscente", amico: "Amico", migliore: "Migliore amico", ignoto: "Da conoscere",
} as const;

/** Nomi delle opere ai livelli 3, 6 e 9. */
export const NOMI_OPERE: Record<Abilita, [string[], string[], string[]]> = {
  studio: [["Trattato sulle mele", "Piccolo libro dei perché"], ["Mappa dei posti morbidi", "Enciclopedia delle pozzanghere"], ["Teoria generale della merenda", "Storia del mondo in dieci righe"]],
  cucina: [["Zuppa del coraggio", "Frittata tonda"], ["Lasagna a sette piani", "Crostata di nuvole"], ["Gran timballo della città", "Torta che non finisce"]],
  costruzione: [["Sgabello quasi dritto", "Mensola emozionata"], ["Armadio con segreto", "Sedia a dondolo doppia"], ["Orologio a campane", "Letto volante (fermo)"]],
  orto: [["Carota numero uno", "Mazzo di ravanelli felici"], ["Zucca gigante Adele", "Rosa che profuma di pane"], ["Albero dei tre frutti", "Giardino in bottiglia"]],
  musica: [["Canzoncina del calzino", "Marcia dei tre passi"], ["Ballata della pozzanghera", "Valzer per zampe corte"], ["Sinfonia del pelo al vento", "Opera buffa in tre sbuffi"]],
  sport: [["Medaglia di cartone", "Coppa del giro intero"], ["Trofeo della capriola", "Coppa dei due pali"], ["Grande coppa della città", "Scarpetta d'oro"]],
};

/** Spiegazioni dei cambiamenti: finiscono nel riepilogo e nelle schede. */
export const PERCHE = {
  educazione: "Gli hai detto: «{risposta}»",
  obiettivoRiuscito: "Ha raggiunto l'obiettivo del giorno",
  obiettivoFallito: "Ci ha provato lo stesso",
  lavoro: "Turno al supermercato",
  lavoroMale: "Turno al supermercato, con danni",
  incontro: "Giornata bella insieme",
  primoIncontro: "Si sono conosciuti",
  litigio: "Hanno litigato {luogo}",
  pace: "Hanno fatto pace",
  regalo: "Gli ha fatto un regalo",
  lezione: "Gli ha insegnato {abilita}",
  gelosia: "Era geloso di {terzo}",
  trascurato: "Non si vedono da {giorni} giorni",
  tentativoGoffo: "Un tentativo un po' goffo",
  operaRegalata: "Gli ha regalato «{opera}»",
  operaVenduta: "Ha venduto «{opera}»",
  dolce: "Un dolcetto al ristorante",
  moneta: "Moneta trovata per terra",
  invito: "Lo ha invitato a merenda",
  bravura: "Gli altri lo hanno visto riuscire",
  figuraccia: "Una figuraccia {luogo}",
  scenata: "Una scenata in pubblico",
  bugia: "Una bugia scoperta",
  casa: "Nuova casa: {casa}",
  acquisto: "Acquisto: {cosa}",
  esperienza: "Esperienza {luogo}",
  visita: "Una visita a casa di {altro}",
  ospite: "È venuto a trovarlo",
  portaChiusa: "{altro} ha trovato la porta chiusa in faccia",
  storia: "La storia: {storia}",
  buonGesto: "Un buon gesto notato in città",
};

export const FACILE = ["difficile", "può andare", "nelle sue corde"];
export const UMORE_INIZIALE = "È appena nato: tutto è nuovo";
export const UMORE_MISTO = "Una giornata con alti e bassi";
export const UMORE_CALMO = "Una notte di sonno ha rimesso tutto a posto";

/** Descrizione a parole del rapporto con chi hai davanti. */
export const FUMETTI_CITTA: Record<"nemico" | "antipatico" | "conoscente" | "amico" | "migliore" | "ignoto", string[]> = {
  nemico: ["Hmpf.", "Ancora lui.", "Cambio strada."],
  antipatico: ["Mah.", "Oggi no.", "Ti ho visto."],
  conoscente: ["Ciao.", "Bella giornata.", "Ehi."],
  amico: ["Ciao, tu!", "Dopo giochiamo?", "Eccolo!"],
  migliore: ["Il mio preferito!", "Abbraccio?", "Ti cercavo!"],
  ignoto: ["Chi sarà?", "Mai visto.", "Che pelo strano."],
};

export const PENSIERI: Record<Espressione, string[]> = {
  neutro: ["Oggi è un giorno. Bene.", "Chissà cosa succede.", "Ho due zampe e un piano."],
  felice: ["Oggi il mondo profuma di pane.", "Saluterei anche i sassi.", "Ho voglia di correre in tondo."],
  triste: ["Ho il pelo pesante.", "Posso stare un po' vicino a te?", "Oggi il cielo è basso."],
  arrabbiato: ["Non sono arrabbiato. È la faccia.", "Oggi non toccatemi la coda.", "Grrr. Piccolo grrr."],
  spaventato: ["Hai sentito anche tu?", "Controlla sotto il letto. E sopra.", "Resto qui dove c'è luce."],
  imbarazzato: ["Mi hanno visto tutti?", "Vorrei un cappello enorme.", "Parliamo d'altro."],
  orgoglioso: ["Mi avete visto ieri? No? Racconto.", "Oggi cammino a petto in fuori.", "Fate largo, con gentilezza."],
  assonnato: ["Cinque minuti. Lunghi.", "Il cuscino mi capisce.", "Sbad… iglio."],
};
