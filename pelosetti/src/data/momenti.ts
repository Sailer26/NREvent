import type { Asse, Azione, LuogoId, RispostaMomento, TipoEvento, Tratto } from "../sim/tipi";

/**
 * Momenti educativi: arrivano dopo un episodio vero della giornata.
 * Ogni risposta sposta UN asse di 2-5 punti e ha un prezzo: nessuna conviene sempre.
 * La "reazione" si vede solo dopo aver scelto. {altro} = compagno coinvolto.
 */
export interface MomentoDef {
  id: string;
  /** L'episodio deve essere di uno di questi tipi. */
  tipi: TipoEvento[];
  luoghi?: LuogoId[];
  azioni?: Azione[];
  tratto?: Tratto;
  /** true: solo se l'episodio è l'obiettivo del giorno. */
  obiettivo?: boolean;
  /** true: serve un compagno nell'episodio. */
  conAltro?: boolean;
  domanda: string;
  risposte: [RispostaMomento, RispostaMomento, RispostaMomento];
}

type Extra = Pick<RispostaMomento, "relazione" | "reputazione" | "monete" | "energia">;
const r = (
  testo: string, asse: Asse, delta: number, umore: number, stile: RispostaMomento["stile"], reazione: string, extra: Extra = {},
): RispostaMomento => ({ testo, asse, delta, umore, stile, reazione, ...extra });

export const MOMENTI: MomentoDef[] = [
  // Litigi
  {
    id: "scuse", tipi: ["litigio"], conAltro: true, domanda: "È ancora tutto gonfio per la lite con {altro}. Cosa gli dici?",
    risposte: [
      r("Vai a chiedere scusa", "gentile", 4, -8, "severo", "Va da {altro} trascinando le zampe. Le scuse escono piccole, ma escono.", { relazione: 9 }),
      r("Hai fatto bene a difenderti", "gentile", -4, 12, "libero", "Gonfia il petto. Per un'ora cammina come un colonnello.", { reputazione: -3, energia: 12 }),
      r("Raccontami cosa è successo", "sereno", 3, 5, "dolce", "Racconta tutto due volte. Alla seconda ride anche lui."),
    ],
  },
  {
    id: "ragione", tipi: ["litigio"], conAltro: true, domanda: "«Avevo ragione io!» dice, e aspetta il tuo parere su {altro}.",
    risposte: [
      r("Forse avevate ragione tutti e due", "sereno", 3, -4, "dolce", "Ci pensa. È una possibilità scandalosa, ma ci pensa.", { relazione: 5 }),
      r("Se hai ragione, dillo a voce alta", "socievole", 4, 6, "libero", "Lo dice a voce altissima. Ora lo sanno anche in periferia.", { relazione: -5, reputazione: 2 }),
      r("Lascia perdere e vai a lavorare", "diligente", 4, -6, "severo", "Borbotta, ma va. Sbattere le scatole aiuta.", { monete: 5 }),
    ],
  },
  {
    id: "vendetta", tipi: ["litigio"], conAltro: true, domanda: "Sta preparando uno scherzetto per {altro}. C'entra una rana.",
    risposte: [
      r("Libera la rana, per favore", "gentile", 3, -5, "severo", "La rana saluta e se ne va. Lui sospira.", { reputazione: 2 }),
      r("Voglio vedere come va a finire", "curioso", 4, 11, "libero", "La rana finisce nella borsa di {altro}. Poi nella borsa di tutti.", { relazione: -8 }),
      r("E se lo scherzo lo faceste insieme?", "socievole", 3, 2, "dolce", "{altro} ha un'idea ancora peggiore. Forse è un'amicizia.", { relazione: 4, reputazione: -3 }),
    ],
  },
  {
    id: "permaloso", tipi: ["litigio"], tratto: "permaloso", conAltro: true, domanda: "Si è offeso con {altro} e non mangia più. Da quattro minuti.",
    risposte: [
      r("Capita a tutti di restarci male", "sereno", 4, 7, "dolce", "Annuisce e riprende a mangiare. Molto.", { monete: -2 }),
      r("Non era poi così grave", "sereno", -2, -6, "severo", "Si offende anche con te. Poi ci ripensa e va da {altro}.", { relazione: 8 }),
      r("Fagli vedere che non ti importa", "gentile", -3, 9, "libero", "Passa davanti a {altro} senza guardarlo. Sei volte.", { reputazione: 3, relazione: -3 }),
    ],
  },
  {
    id: "geloso", tipi: ["litigio", "amicizia", "solitudine"], tratto: "geloso", conAltro: true, domanda: "«Ma {altro} è amico mio o amico di tutti?»",
    risposte: [
      r("Può essere amico tuo e anche degli altri", "sereno", 4, -5, "dolce", "Ci mette un po'. Poi saluta gli amici di {altro}. Uno alla volta.", { relazione: 4 }),
      r("Diglielo, che ci tieni", "socievole", 3, 4, "libero", "Glielo dice tutto d'un fiato. {altro} diventa rosso.", { relazione: 6, reputazione: -2 }),
      r("Trovati anche altri amici", "curioso", 3, 3, "severo", "Guarda in giro. In effetti la città è piena.", { relazione: -5, reputazione: 3 }),
    ],
  },
  // Disastri
  {
    id: "riprova", tipi: ["disastro"], domanda: "È andata male. Ti guarda da sotto la frangia.",
    risposte: [
      r("Riprova subito", "diligente", 4, -7, "severo", "Riprova. Va male in un modo diverso: è un progresso.", { energia: -8, monete: 3 }),
      r("Per oggi basta così", "diligente", -3, 9, "libero", "Si sdraia per terra dov'è. Sembra felicissimo.", { energia: 14 }),
      r("Raccontami dove si è inceppato", "curioso", 3, 3, "dolce", "Spiega l'errore con un disegno. Il disegno è bellissimo."),
    ],
  },
  {
    id: "risata", tipi: ["disastro"], domanda: "Tutti ridono di quello che ha combinato. Lui no, ancora.",
    risposte: [
      r("Ridi anche tu", "sereno", 4, 6, "dolce", "Ride per primo del secondo giro. Vince lui.", { energia: -5 }),
      r("Digli di smettere", "gentile", -3, 2, "libero", "«BASTA!» Smettono. Anche gli uccellini.", { reputazione: 3 }),
      r("Fai un inchino", "socievole", 4, 4, "libero", "Si inchina. Applauso. Si inchina ancora. Per un'ora.", { reputazione: 2, energia: -9 }),
    ],
  },
  {
    id: "danno", tipi: ["disastro"], luoghi: ["supermercato", "ristorante", "officina"], domanda: "Qualcosa si è rotto. Qualcuno deve pagare.",
    risposte: [
      r("Stai più attento, la prossima volta", "curioso", -4, -8, "severo", "Da oggi guarda ogni piatto prima di respirargli vicino. E paga il danno.", { monete: -5, reputazione: 4 }),
      r("Pulisci e chiedi scusa", "gentile", 4, -3, "dolce", "Pulisce così bene che ora si vede quanto era sporco.", { energia: -12, reputazione: 2 }),
      r("Fai finta di niente", "gentile", -3, 7, "libero", "Fischietta. È il fischio più sospetto della città.", { reputazione: -4, monete: 4 }),
    ],
  },
  {
    id: "zuppa", tipi: ["disastro"], luoghi: ["ristorante"], azioni: ["bruciare", "cucinare"], domanda: "Il piatto fuma. Ti chiede se è ancora buono.",
    risposte: [
      r("Assaggialo tu per primo", "curioso", 4, -3, "libero", "Assaggia. Diventa verde. Dice «interessante».", { energia: -6, monete: 3 }),
      r("Buttalo e ricomincia con calma", "sereno", 3, 2, "dolce", "Respira, pulisce, ricomincia. Il fumo adesso è più piccolo.", { monete: -3 }),
      r("Segui la ricetta e non inventare", "curioso", -3, -5, "severo", "Legge la ricetta. «Ah, si toglie il guscio.»"),
    ],
  },
  {
    id: "bugia", tipi: ["disastro"], tratto: "bugiardo", domanda: "«È stato un tasso», dice. Non ci sono tassi in città.",
    risposte: [
      r("Con me puoi dire la verità", "sereno", 4, 3, "dolce", "Silenzio. «…Il tasso ero io.»", { reputazione: -2 }),
      r("Le bugie hanno le zampe corte", "gentile", 3, -8, "severo", "Si guarda le zampe. In effetti.", { reputazione: 3 }),
      r("Che storia! E poi?", "curioso", 4, 10, "libero", "Il tasso adesso ha un cappello e una zia. Tutti vogliono il seguito.", { reputazione: -3, monete: 3 }),
    ],
  },
  {
    id: "testardo", tipi: ["disastro"], tratto: "testardo", domanda: "Vuole rifarlo identico. Dice che è il mondo a sbagliare.",
    risposte: [
      r("Prova in un altro modo", "curioso", 4, -5, "severo", "Prova al contrario. Il contrario funziona quasi."),
      r("Fallo a modo tuo", "diligente", 3, 7, "libero", "Lo rifà identico. Il mondo non cede. Lui nemmeno.", { energia: -10 }),
      r("Chiedi una mano a qualcuno", "socievole", 3, -3, "dolce", "Chiede aiuto guardando da un'altra parte, ma chiede.", { reputazione: 3 }),
    ],
  },
  {
    id: "distratto", tipi: ["disastro", "sorpresa"], tratto: "distratto", domanda: "Si è perso a metà di quello che stava facendo. Guarda una nuvola.",
    risposte: [
      r("Una cosa alla volta", "diligente", 4, -5, "severo", "Finisce la cosa. Poi finisce anche la nuvola."),
      r("Com'è la nuvola?", "curioso", 3, 8, "dolce", "«Somiglia a uno che ha dimenticato qualcosa.»", { energia: 5 }),
      r("Fai con calma, il mondo aspetta", "sereno", 3, 4, "libero", "Il mondo aspetta. La campanella un po' meno.", { reputazione: -2 }),
    ],
  },
  // Riuscite
  {
    id: "bravo", tipi: ["riuscita"], domanda: "Gli è riuscito! Saltella e aspetta che tu dica qualcosa.",
    risposte: [
      r("Bravo, ti sei impegnato", "diligente", 3, 7, "dolce", "Si impegna anche a ricevere il complimento."),
      r("Sei il più bravo di tutti!", "gentile", -3, 13, "libero", "Lo racconta a tutti. In ordine alfabetico.", { reputazione: 3, energia: 6 }),
      r("Insegnalo a qualcun altro", "gentile", 4, 1, "severo", "Spiega tutto a un piccione, poi a un bambino. Migliora.", { reputazione: 3, energia: -8 }),
    ],
  },
  {
    id: "ancora", tipi: ["riuscita"], domanda: "Ce l'ha fatta e adesso vorrebbe già smettere.",
    risposte: [
      r("Ancora una volta, dai", "diligente", 4, -5, "severo", "Lo rifà. Un po' meglio, con un po' più di sbuffi.", { energia: -8, monete: 4 }),
      r("Goditela", "diligente", -3, 8, "dolce", "Si siede al sole e se la gode. È bravissimo anche in questo."),
      r("Ora prova qualcosa di più difficile", "curioso", 4, 0, "libero", "Prova. È difficile. Gli brillano gli occhi.", { energia: -6, reputazione: 1 }),
    ],
  },
  {
    id: "vanto", tipi: ["riuscita"], tratto: "vanitoso", domanda: "Si sta facendo l'applauso da solo. È un bell'applauso.",
    risposte: [
      r("Condividi il merito con gli altri", "gentile", 4, -4, "severo", "Ringrazia tutti. Anche una sedia.", { reputazione: 3 }),
      r("Applaudo anch'io!", "socievole", 3, 10, "libero", "Bis. Tris. Alla fine applaude tutta la strada.", { energia: -6 }),
      r("Lo sai tu, e basta così", "socievole", -3, 2, "dolce", "Prova a saperlo in silenzio. Dura quasi un minuto."),
    ],
  },
  {
    id: "gara", tipi: ["riuscita", "disastro"], luoghi: ["campo"], tratto: "competitivo", domanda: "«Quanti ne ho battuti?» chiede. Era un allenamento.",
    risposte: [
      r("L'importante è divertirsi", "sereno", 4, -3, "dolce", "Si diverte. Conta quanto si diverte. Ha vinto."),
      r("La prossima volta ancora di più", "sereno", -4, 6, "libero", "Fa dieci flessioni. Due sono vere.", { energia: -10, reputazione: 2 }),
      r("Fai i complimenti agli altri", "gentile", 4, -5, "severo", "Stringe tutte le zampe. Una un po' troppo forte.", { reputazione: 3 }),
    ],
  },
  {
    id: "mancia", tipi: ["riuscita"], luoghi: ["supermercato"], domanda: "Ha in zampa le monete del turno. Gli occhi vanno alla vetrina.",
    risposte: [
      r("Mettile via per la casa", "diligente", 4, -4, "severo", "Le mette nel calzino. Il calzino tintinna fiero.", { monete: 5 }),
      r("Compra qualcosa per tutti", "gentile", 4, 5, "dolce", "Caramelle per tutta la fila. La fila si allunga.", { monete: -5, reputazione: 4 }),
      r("Comprati una cosa che non conosci", "curioso", 4, 9, "libero", "Compra un «coso». Nessuno sa cosa sia. È perfetto.", { monete: -4 }),
    ],
  },
  // Amicizie
  {
    id: "invito", tipi: ["amicizia"], conAltro: true, domanda: "{altro} vorrebbe restare ancora un po' con lui.",
    risposte: [
      r("Restate insieme", "socievole", 4, 6, "libero", "Restano. Il tempo passa. Le monete anche.", { relazione: 6, energia: -10, monete: -3 }),
      r("Prima finisci quello che devi fare", "diligente", 4, -5, "severo", "Finisce in fretta e torna da {altro}, che lo ha aspettato.", { monete: 4, relazione: -2 }),
      r("Decidi tu", "curioso", 3, 4, "dolce", "Decide di giocare lavorando. Un po' tutti e due, un po' nessuno."),
    ],
  },
  {
    id: "segreto", tipi: ["amicizia"], conAltro: true, domanda: "{altro} gli ha confidato un segreto. Gli sta scoppiando in bocca.",
    risposte: [
      r("I segreti si tengono", "gentile", 3, -5, "severo", "Lo tiene stretto con due zampe sulla bocca.", { relazione: 7 }),
      r("A me puoi dirlo", "socievole", 3, 6, "libero", "Te lo dice. {altro} ha paura delle piume. Ora lo sanno tre persone.", { relazione: -4, energia: 6 }),
      r("Scrivilo e mettilo via", "socievole", -3, 2, "dolce", "Lo scrive, lo piega, lo mangia. Sicurezza massima."),
    ],
  },
  {
    id: "primo", tipi: ["amicizia"], azioni: ["salutare", "parlare"], conAltro: true, domanda: "Ha parlato con {altro} e adesso non sa se è andata bene.",
    risposte: [
      r("Sei stato bravissimo", "socievole", 4, 8, "dolce", "Lo rifà subito con il fornaio. E con il pane.", { energia: -5 }),
      r("Chiedigli di rivedervi", "socievole", 3, -4, "severo", "Glielo chiede sottovoce. {altro} dice sì sottovoce.", { relazione: 8 }),
      r("Non serve piacere a tutti", "socievole", -3, 4, "libero", "Rilascia le spalle. Non sapeva di averle.", { relazione: -2, energia: 5 }),
    ],
  },
  {
    id: "generoso", tipi: ["amicizia", "pace"], tratto: "generoso", conAltro: true, domanda: "Vuole regalare a {altro} metà delle sue cose. Quella buona.",
    risposte: [
      r("Che bel gesto", "gentile", 4, 7, "dolce", "Regala mezzo panino e metà coperta. {altro} è commosso.", { relazione: 6, monete: -6 }),
      r("Tieni qualcosa anche per te", "diligente", 3, -3, "severo", "Tiene il panino. Ci pensa tutta la sera.", { monete: 4 }),
      r("Regalagli una cosa fatta da te", "curioso", 4, 3, "libero", "Fa un ritratto di {altro}. Sembra una zucchina. Piace.", { relazione: 3, energia: -8 }),
    ],
  },
  {
    id: "pace", tipi: ["pace"], conAltro: true, domanda: "Ha fatto pace con {altro}. Ora gli tremano un po' le zampe.",
    risposte: [
      r("Sono fiero di te", "gentile", 3, 9, "dolce", "Diventa alto due centimetri in più.", { energia: 3 }),
      r("Organizza qualcosa con {altro}", "socievole", 4, 0, "libero", "Organizzano un picnic. Dimenticano il cibo. Bellissimo.", { relazione: 6, energia: -8 }),
      r("La prossima volta conta fino a dieci", "sereno", 4, -5, "severo", "Conta. Al sette si dimentica perché era arrabbiato."),
    ],
  },
  // Solitudine e sorprese
  {
    id: "solo", tipi: ["solitudine"], domanda: "È rimasto solo. Disegna cerchi per terra con la coda.",
    risposte: [
      r("Vai a salutare qualcuno", "socievole", 4, -6, "severo", "Saluta un passante. Il passante ricambia! Il passante era una statua, ma ricambia.", { reputazione: 2 }),
      r("Stare soli può essere bello", "socievole", -3, 5, "dolce", "Disegna un cerchio perfetto. Ci si siede dentro.", { energia: 6 }),
      r("Vai a scoprire cosa c'è laggiù", "curioso", 4, 3, "libero", "Laggiù c'è un altro laggiù. Torna impolverato e contento.", { energia: -8 }),
    ],
  },
  {
    id: "casa", tipi: ["solitudine", "sorpresa"], luoghi: ["casa"], domanda: "È sotto la coperta e non vuole uscire. Spunta solo un orecchio.",
    risposte: [
      r("Resta quanto vuoi", "diligente", -3, 9, "libero", "L'orecchio dice grazie.", { energia: 18 }),
      r("Forza, la giornata non è finita", "diligente", 4, -6, "severo", "Esce con la coperta addosso. È un inizio.", { monete: 4 }),
      r("Faccio posto anche a me?", "gentile", 3, 6, "dolce", "Solleva un angolo della coperta. È il gesto più grande che conosca.", { energia: 6 }),
    ],
  },
  {
    id: "trovato", tipi: ["sorpresa"], domanda: "Ha trovato qualcosa e non sa se è permesso essere così contento.",
    risposte: [
      r("Chiedi se qualcuno l'ha perso", "gentile", 4, -3, "severo", "Chiede a tutti. Un signore ringrazia. Un altro ringrazia per sicurezza.", { reputazione: 4, monete: -2 }),
      r("Fallo vedere a tutti", "socievole", 4, 7, "libero", "Fa il giro della città tenendolo in alto. Corteo di sei.", { energia: -8 }),
      r("Goditelo in silenzio", "socievole", -3, 5, "dolce", "Sorride da solo fino a sera. Non spiega a nessuno.", { energia: 4 }),
    ],
  },
];
