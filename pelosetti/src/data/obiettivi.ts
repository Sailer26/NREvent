import type { Abilita, Asse, Azione, Carattere, LuogoId, Prova, Tratto } from "../sim/tipi";

/**
 * Obiettivi del mattino. Un obiettivo viene proposto solo se TUTTE le condizioni sono vere,
 * quindi il motivo mostrato è sempre vero.
 * {altro} = compagno scelto, {abilita}, {livello}, {casa} = riempiti dalla situazione.
 */
export type Serve =
  | "nemico" | "amico" | "sconosciuto" | "conoscente" | "trascurato" | "litigio"
  | "abilitaNuova" | "pocheMonete" | "umoreBasso" | "energiaBassa" | "casaVicina" | "insegnante" | "cattivaFama";

export interface ObiettivoDef {
  id: string;
  testo: string;
  motivo: string;
  luogo: LuogoId | "abilita" | "abitudine";
  prova: Prova | { tipo: "abilita"; abilita: "nuova" | "difficile" };
  premio: number;
  peso: number;
  min?: Partial<Carattere>;
  max?: Partial<Carattere>;
  tratto?: Tratto;
  serve?: Serve;
  riesce: [testo: string, dice: string];
  fallisce: [testo: string, dice: string];
}

const ab = (id: string, abilita: Abilita, luogo: LuogoId, testo: string, riesce: [string, string], fallisce: [string, string]): ObiettivoDef => ({
  id, testo, luogo, riesce, fallisce, prova: { tipo: "abilita", abilita }, premio: 9, peso: 1.1,
  motivo: "In {abilita} è al livello {livello}: può solo migliorare.",
});

const asse = (a: Asse, azione: Azione): Prova => ({ tipo: "asse", asse: a, azione });

export const OBIETTIVI: ObiettivoDef[] = [
  ab("studio", "studio", "scuola", "Impara qualcosa di nuovo a scuola", ["Impara una parola nuova e la usa subito male. Ma la sa.", "Perbacco! È questa."], ["La lezione era lunga. L'attenzione no.", "Ho seguito fino a «buongiorno»."]),
  ab("cucina", "cucina", "ristorante", "Cucina un piatto senza chiamare i pompieri", ["Il piatto è cotto. I pompieri mangiano con lui.", "Offre la casa."], ["I pompieri arrivano. Portano il dolce.", "Almeno loro sono organizzati."]),
  ab("costruzione", "costruzione", "officina", "Costruisci qualcosa che stia in piedi", ["Sta in piedi! Pende, ma con convinzione.", "È lo stile torre."], ["Sta in piedi quanto basta per dire «guarda».", "L'avete visto? No? Peccato."]),
  ab("orto", "orto", "orto", "Fai crescere qualcosa nell'orto", ["Spunta una fogliolina. La presenta a tutti.", "È mia figlia."], ["Non cresce niente. Lui intanto è cresciuto un po'.", "Allora l'acqua funziona."]),
  ab("musica", "musica", "teatro", "Impara una canzone intera", ["Canta tutta la canzone, compreso «ritornello due volte».", "Era scritto lì!"], ["Impara il titolo. È già qualcosa.", "Il titolo è la parte migliore."]),
  ab("sport", "sport", "campo", "Finisci l'allenamento al campo", ["Finisce l'allenamento e anche la borraccia di tutti.", "Idratazione di squadra."], ["Finisce prima il fiato dell'allenamento.", "Io e il prato ci conosciamo meglio."]),
  {
    id: "turno", testo: "Fai un turno al supermercato", motivo: "Un po' di monete fa sempre comodo.", luogo: "supermercato",
    prova: { tipo: "lavoro" }, premio: 8, peso: 1.1,
    riesce: ["Finisce il turno con tutte le scatole al loro posto.", "E tutte le zampe."],
    fallisce: ["Il turno finisce prima di lui.", "Mi pagano a sbadigli?"],
  },
  {
    id: "risparmio", testo: "Metti via qualche moneta per la casa", motivo: "Ha poche monete e sogna una casa più grande.", luogo: "supermercato",
    prova: { tipo: "lavoro" }, premio: 10, peso: 2, serve: "pocheMonete",
    riesce: ["Guadagna le sue monete e le conta quattro volte.", "Sono sempre queste. Belle."],
    fallisce: ["Lavora tanto, soprattutto a rimediare ai danni.", "Straordinari. Miei."],
  },
  {
    id: "progetto", testo: "Fai pratica: ti serve per costruire {casa}", motivo: "Per la prossima casa gli manca esperienza in Costruzione.", luogo: "officina",
    prova: { tipo: "abilita", abilita: "costruzione" }, premio: 10, peso: 2.6, serve: "casaVicina",
    riesce: ["Disegna il progetto e il progetto sta in piedi.", "Prima di me, addirittura."],
    fallisce: ["Misura due volte, taglia una, si confonde tre.", "Il metro mentiva."],
  },
  {
    id: "saluta", testo: "Saluta qualcuno che non conosci", motivo: "È timido e in città c'è ancora qualcuno da conoscere.", luogo: "piazza",
    prova: { tipo: "incontro", asse: "socievole", esito: "amicizia", azione: "salutare" }, premio: 11, peso: 2.8, max: { socievole: 50 }, serve: "sconosciuto",
    riesce: ["Saluta {altro} per primo. A voce bassissima, ma per primo.", "L'ho detto davvero? L'ho detto!"],
    fallisce: ["Si avvicina a {altro}, apre la bocca e saluta il lampione.", "Il lampione è stato gentile."],
  },
  {
    id: "palco", testo: "Canta una canzone davanti a tutti", motivo: "Si vergogna in pubblico: sul palco può allenarsi.", luogo: "teatro",
    prova: { tipo: "abilita", abilita: "musica" }, premio: 12, peso: 2, max: { socievole: 42 },
    riesce: ["Canta a occhi chiusi. Li apre sull'applauso.", "Eravate qui tutto il tempo?"],
    fallisce: ["Canta girato verso il muro. Il muro gradisce.", "Acustica perfetta."],
  },
  {
    id: "folla", testo: "Organizza un gioco in piazza", motivo: "Adora stare in mezzo agli altri.", luogo: "piazza",
    prova: asse("socievole", "ballare"), premio: 10, peso: 2, min: { socievole: 60 },
    riesce: ["Il gioco funziona. Le regole le capisce solo lui.", "Vince chi ride. Avete vinto."],
    fallisce: ["Spiega le regole così a lungo che fa buio.", "Regola quarantadue…"],
  },
  {
    id: "pace", testo: "Fai pace con {altro}", motivo: "Hanno litigato da poco e ci pensa ancora.", luogo: "piazza",
    prova: { tipo: "incontro", asse: "gentile", esito: "pace", azione: "abbracciare" }, premio: 12, peso: 4, serve: "litigio",
    riesce: ["Dice «scusa» a {altro}. {altro} dice «scusa» più forte.", "SCUSA! No, scusa TU!"],
    fallisce: ["Va a scusarsi con {altro} e finisce per spiegare chi aveva ragione.", "Cioè io. Ma scusa."],
  },
  {
    id: "nemico", testo: "Stai vicino a {altro} senza litigare", motivo: "Con {altro} non corre buon sangue.", luogo: "piazza",
    prova: { tipo: "incontro", asse: "sereno", esito: "pace", azione: "salutare" }, premio: 13, peso: 2.6, serve: "nemico",
    riesce: ["Passa accanto a {altro} e dice «bella giornata». Pioveva.", "Però civilissimi."],
    fallisce: ["Dura undici secondi. È un record, comunque.", "Dodici sarebbero stati troppi."],
  },
  {
    id: "puntuale", testo: "Arriva puntuale a scuola", motivo: "È un po' pigro e la campanella non aspetta.", luogo: "scuola",
    prova: asse("diligente", "correre"), premio: 11, peso: 2.6, max: { diligente: 46 },
    riesce: ["Arriva così presto che deve aprire lui la scuola.", "Dov'è la luce?"],
    fallisce: ["Arriva puntuale. Per la lezione di domani.", "Tecnicamente in anticipo."],
  },
  {
    id: "finire", testo: "Finisci un lavoretto che hai iniziato", motivo: "Comincia tante cose e ne finisce poche.", luogo: "officina",
    prova: { tipo: "abilita", abilita: "costruzione" }, premio: 11, peso: 2.4, max: { diligente: 42 },
    riesce: ["Finisce il lavoretto. Lo guarda. Non sa più a cosa serve.", "Ma è finito!"],
    fallisce: ["Finisce… la colla.", "Una cosa l'ho finita."],
  },
  {
    id: "compiti", testo: "Aiuta la maestra a riordinare l'aula", motivo: "È diligente: gli piace rendersi utile.", luogo: "scuola",
    prova: asse("diligente", "lavorare"), premio: 10, peso: 1.8, min: { diligente: 62 },
    riesce: ["Mette in ordine i gessetti per umore.", "Questo è un po' giù."],
    fallisce: ["Riordina così bene che nessuno trova più niente.", "È tutto al sicuro. Ovunque."],
  },
  {
    id: "nuova", testo: "Prova qualcosa di mai provato: {abilita}", motivo: "È curioso e {abilita} non l'ha ancora provata.", luogo: "abilita",
    prova: { tipo: "abilita", abilita: "nuova" }, premio: 11, peso: 2.6, min: { curioso: 52 }, serve: "abilitaNuova",
    riesce: ["Prima volta e gli riesce. Decide di non riprovare mai più.", "Mi ritiro da campione."],
    fallisce: ["Prima volta. Si vede, che è la prima volta.", "Però adesso è la seconda."],
  },
  {
    id: "mistero", testo: "Scopri cosa c'è dietro la fontana", motivo: "Troppo curioso per non guardare.", luogo: "piazza",
    prova: asse("curioso", "sorpresa"), premio: 10, peso: 1.8, min: { curioso: 64 },
    riesce: ["Dietro la fontana c'è il resto della fontana. Splendido.", "Lo sospettavo."],
    fallisce: ["Si sporge per guardare meglio. Splash.", "Ho visto. È bagnato."],
  },
  {
    id: "coraggio", testo: "Prova lo scivolo alto del campo", motivo: "È molto prudente: un piccolo coraggio gli farebbe bene.", luogo: "campo",
    prova: { tipo: "abilita", abilita: "sport" }, premio: 12, peso: 2.4, max: { curioso: 44 },
    riesce: ["Scende dallo scivolo urlando. Poi chiede di rifarlo.", "AAAAA! Ancora!"],
    fallisce: ["Sale, guarda giù e saluta. Lo aiutano a scendere dalla scala.", "Bel panorama, comunque."],
  },
  {
    id: "calma", testo: "Resta dieci minuti in piazza senza preoccuparti", motivo: "È spesso in ansia: ha bisogno di una pausa.", luogo: "piazza",
    prova: asse("sereno", "esultare"), premio: 11, peso: 2.4, max: { sereno: 46 },
    riesce: ["Dieci minuti sereni. Poi si preoccupa di essere stato bene.", "È normale, vero?"],
    fallisce: ["Si preoccupa di dover non preoccuparsi.", "Quanto manca? Quanto manca?"],
  },
  {
    id: "consola", testo: "Aiuta {altro} a calmarsi", motivo: "È un tipo sereno e {altro} si fida di lui.", luogo: "piazza",
    prova: { tipo: "incontro", asse: "sereno", esito: "amicizia", azione: "abbracciare" }, premio: 10, peso: 1.8, min: { sereno: 60 }, serve: "amico",
    riesce: ["Respira con {altro}. Dentro, fuori, merenda.", "La merenda è la parte importante."],
    fallisce: ["Dice «calmati» a {altro}. Non aveva mai funzionato, infatti.", "CALMATI! …Ops."],
  },
  {
    id: "gentile", testo: "Di' una cosa gentile a {altro}", motivo: "Ultimamente è un po' scontroso.", luogo: "piazza",
    prova: { tipo: "incontro", asse: "gentile", esito: "amicizia", azione: "parlare" }, premio: 11, peso: 2.4, max: { gentile: 46 }, serve: "conoscente",
    riesce: ["Dice a {altro} «hai delle belle orecchie». Era sincero.", "Non fatemelo ripetere."],
    fallisce: ["Dice a {altro} «oggi puzzi meno». Voleva essere gentile.", "Era un complimento!"],
  },
  {
    id: "spesa", testo: "Aiuta {altro} con la spesa", motivo: "È gentile e {altro} ha le borse pesanti.", luogo: "supermercato",
    prova: { tipo: "incontro", asse: "gentile", esito: "amicizia", azione: "lavorare" }, premio: 10, peso: 1.8, min: { gentile: 58 }, serve: "conoscente",
    riesce: ["Porta le borse di {altro} e solo un uovo sviene.", "Riposa in pace, ovetto."],
    fallisce: ["Porta le borse di {altro}. A casa di qualcun altro.", "Hanno gradito molto."],
  },
  {
    id: "geloso", testo: "Lascia che {altro} giochi anche con gli altri", motivo: "È geloso e tiene molto a {altro}.", luogo: "piazza",
    prova: { tipo: "incontro", asse: "sereno", esito: "amicizia", azione: "salutare" }, premio: 12, peso: 3, tratto: "geloso", serve: "amico",
    riesce: ["Guarda {altro} giocare con gli altri e applaude. Quasi convinto.", "Bravi. Sì. Bravi."],
    fallisce: ["Si mette tra {altro} e gli altri, casualmente, sei volte.", "Passavo di qui."],
  },
  {
    id: "regalo", testo: "Fai un pensierino a {altro}", motivo: "È generoso e gli piace fare sorprese.", luogo: "piazza",
    prova: { tipo: "incontro", asse: "gentile", esito: "regalo", azione: "regalare" }, premio: 10, peso: 2.4, tratto: "generoso", serve: "conoscente",
    riesce: ["Regala a {altro} una foglia. È la foglia giusta.", "L'ho scelta tra mille. Tredici."],
    fallisce: ["Incarta il regalo per {altro} e ci resta incartato.", "Sorpresa! Aiuto."],
  },
  {
    id: "gara", testo: "Vinci la gara di corsa", motivo: "È competitivo: oggi al campo si corre.", luogo: "campo",
    prova: { tipo: "abilita", abilita: "sport" }, premio: 13, peso: 2.6, tratto: "competitivo",
    riesce: ["Vince la gara e fa il giro d'onore più veloce della gara.", "Il traguardo era in mezzo."],
    fallisce: ["Arriva ultimo e chiede il riconteggio.", "Contate al contrario."],
  },
  {
    id: "attento", testo: "Porta a termine la lista della spesa", motivo: "È distratto: ieri ha comprato solo la lista.", luogo: "supermercato",
    prova: asse("diligente", "lavorare"), premio: 11, peso: 2.6, tratto: "distratto",
    riesce: ["Compra tutto. Anche «ricordati la lista».", "Mancava solo quello."],
    fallisce: ["Torna con un cetriolo e tantissima fierezza.", "C'era scritto pane?"],
  },
  {
    id: "aiuto", testo: "Chiedi un consiglio a {altro}", motivo: "È testardo: chiedere aiuto gli costa.", luogo: "piazza",
    prova: { tipo: "incontro", asse: "gentile", esito: "amicizia", azione: "parlare" }, premio: 11, peso: 2.4, tratto: "testardo", serve: "conoscente",
    riesce: ["Chiede un consiglio a {altro} e lo segue. Testimoni increduli.", "Lo sapevo già. Però grazie."],
    fallisce: ["Chiede un consiglio a {altro} e gli spiega perché è sbagliato.", "Prossima domanda?"],
  },
  {
    id: "poesia", testo: "Scrivi una poesia per {altro}", motivo: "È romantico e {altro} gli sta a cuore.", luogo: "teatro",
    prova: { tipo: "incontro", asse: "socievole", esito: "amicizia", azione: "regalare" }, premio: 11, peso: 2.4, tratto: "romantico", serve: "amico",
    riesce: ["Legge la poesia a {altro}. Rima «cuore» con «frigorifero».", "È verso libero. Liberissimo."],
    fallisce: ["Perde la poesia per {altro}. La trova un piccione. Piange.", "Almeno a lui è arrivata."],
  },
  {
    id: "lamento", testo: "Passa una mattina senza lamentarti", motivo: "È brontolone, ma sotto sotto è tenero.", luogo: "piazza",
    prova: asse("sereno", "solo"), premio: 11, peso: 2.6, tratto: "brontolone",
    riesce: ["Non si lamenta per una mattina. Gli fa male la mandibola.", "Non lo sto dicendo. Lo penso."],
    fallisce: ["Si lamenta che non può lamentarsi.", "È un'ingiustizia bellissima."],
  },
  {
    id: "verita", testo: "Racconta la verità su una marachella", motivo: "Quando ha paura racconta bugie.", luogo: "scuola",
    prova: asse("sereno", "parlare"), premio: 12, peso: 2.6, tratto: "bugiardo",
    riesce: ["Confessa: il disegno sul muro è suo. È anche firmato.", "La firma era un indizio."],
    fallisce: ["Racconta la verità, ma ci aggiunge un drago.", "Piccolo. Un drago piccolo."],
  },
  {
    id: "promessa", testo: "Mantieni la promessa fatta a {altro}", motivo: "È leale: per {altro} ci sarebbe sempre.", luogo: "abitudine",
    prova: { tipo: "incontro", asse: "diligente", esito: "amicizia", azione: "abbracciare" }, premio: 10, peso: 2.4, tratto: "leale", serve: "amico",
    riesce: ["Si presenta da {altro} all'ora giusta con due merende.", "Una è di scorta. Per me."],
    fallisce: ["Arriva da {altro} all'ora giusta del giorno sbagliato.", "Sono leale, non preciso."],
  },
  {
    id: "spettinato", testo: "Esci con il pelo spettinato", motivo: "È vanitoso: oggi niente specchio.", luogo: "piazza",
    prova: asse("sereno", "ballare"), premio: 11, peso: 2.6, tratto: "vanitoso",
    riesce: ["Esce spettinato e lancia una moda. Domani tutti spettinati.", "Io l'avevo detto prima."],
    fallisce: ["Attraversa la piazza dietro un vaso. Con le gambe.", "Quale pelosetto? Sono un ficus."],
  },
  {
    id: "vetrina", testo: "Resisti alla torta in vetrina", motivo: "È goloso e oggi c'è la torta alla crema.", luogo: "ristorante",
    prova: asse("diligente", "cucinare"), premio: 11, peso: 2.6, tratto: "goloso",
    riesce: ["Guarda la torta, la torta guarda lui. Vince lui.", "Ci siamo capiti."],
    fallisce: ["Resiste alla torta. Ai bignè, però, nessuno aveva detto nulla.", "Regolamento poco chiaro."],
  },
  {
    id: "insieme", testo: "Passa del tempo con {altro}", motivo: "{altro} è suo amico: le amicizie vanno annaffiate.", luogo: "abitudine",
    prova: { tipo: "incontro", asse: "socievole", esito: "amicizia", azione: "ballare" }, premio: 9, peso: 1.5, serve: "amico",
    riesce: ["Passa la mattina con {altro} a fare niente. Benissimo.", "Niente così non l'avevo mai fatto."],
    fallisce: ["Aspetta {altro} davanti alla porta. Quella sbagliata.", "Porta simpatica, però."],
  },
  {
    id: "trascurato", testo: "Vai a trovare {altro}", motivo: "Non vede {altro} da giorni e l'amicizia si raffredda.", luogo: "abitudine",
    prova: { tipo: "incontro", asse: "socievole", esito: "amicizia", azione: "abbracciare" }, premio: 10, peso: 3, serve: "trascurato",
    riesce: ["{altro} lo vede arrivare e corre. Si scontrano a metà.", "Mi sei mancato in faccia."],
    fallisce: ["Bussa da {altro}, si vergogna e scappa. Lascia una scarpa.", "Non avevo nemmeno le scarpe."],
  },
  {
    id: "conoscere", testo: "Conosci meglio {altro}", motivo: "Con {altro} si conoscono, ma non sono ancora amici.", luogo: "piazza",
    prova: { tipo: "incontro", asse: "socievole", esito: "amicizia", azione: "parlare" }, premio: 9, peso: 1.6, serve: "conoscente",
    riesce: ["Scopre che {altro} ha paura delle fragole. Mantiene il segreto.", "Non dirò «fragole». Ops."],
    fallisce: ["Chiede a {altro} «come ti chiami?». Per la quarta volta.", "Ma stavolta ascolto."],
  },
  {
    id: "maestro", testo: "Fatti insegnare {abilita} da {altro}", motivo: "{abilita} gli riesce difficile, ma {altro} è bravo.", luogo: "abilita",
    prova: { tipo: "incontro", asse: "gentile", esito: "lezione", azione: "parlare" }, premio: 10, peso: 2.6, serve: "insegnante",
    riesce: ["{altro} spiega, lui capisce. Tutti e due sorpresi.", "Spiegato così lo capisce anche un sasso."],
    fallisce: ["{altro} spiega, lui annuisce, poi fa tutto al contrario.", "Annuivo per educazione."],
  },
  {
    id: "coccole", testo: "Fai una cosa che ti tira su", motivo: "Oggi è giù di morale.", luogo: "piazza",
    prova: asse("curioso", "ballare"), premio: 9, peso: 2.8, serve: "umoreBasso",
    riesce: ["Salta in tutte le pozzanghere. Anche in quelle asciutte.", "Quelle erano le migliori."],
    fallisce: ["Cerca di tirarsi su. Si tira su la coperta.", "È comunque salire."],
  },
  {
    id: "riposo", testo: "Prenditi una mattina di riposo", motivo: "Ha poca energia e gli occhi a mezz'asta.", luogo: "casa",
    prova: { tipo: "riposo" }, premio: 5, peso: 3, serve: "energiaBassa",
    riesce: ["Dorme così bene che il cuscino chiede il cambio.", "Ancora cinque minuti. O giorni."],
    fallisce: ["Si riposa così forte che si stanca.", "Che fatica, il relax."],
  },
  {
    id: "figura", testo: "Fai qualcosa di utile per la città", motivo: "In città si parla male di lui: è ora di rimediare.", luogo: "piazza",
    prova: asse("gentile", "lavorare"), premio: 10, peso: 2.8, serve: "cattivaFama",
    riesce: ["Raccoglie le cartacce e lucida la statua. Sul naso.", "Ora sorride. Quasi."],
    fallisce: ["Pulisce la piazza spostando tutto nella piazza accanto.", "Questa però brilla."],
  },
];
