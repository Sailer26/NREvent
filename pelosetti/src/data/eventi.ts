import type { Azione, Espressione, LuogoId, TipoEvento, Tratto } from "../sim/tipi";

/**
 * Testi degli eventi. Puoi cambiarli liberamente.
 * {nome} = il mio pelosetto, {altro} = il compagno coinvolto.
 * "dice" è il fumetto in città e la possibile battuta finale del video: tienilo corto.
 * Un evento con "tratto" esce solo se il mio pelosetto ha quel tratto.
 * "prima: true" è riservato al primo incontro con qualcuno.
 */
export interface TestoEvento {
  id: string;
  luogo: LuogoId | "ovunque";
  tipo: TipoEvento;
  testo: string;
  dice: string;
  azione: Azione;
  faccia: Espressione;
  tratto?: Tratto;
  prima?: boolean;
  /** Monete trovate. */
  monete?: number;
}

type Riga = [testo: string, dice: string, azione: Azione, faccia: Espressione, extra?: { tratto?: Tratto; prima?: boolean; monete?: number }];

const gruppo = (sigla: string, luogo: LuogoId | "ovunque", tipo: TipoEvento, righe: Riga[]): TestoEvento[] =>
  righe.map(([testo, dice, azione, faccia, extra], i) => ({ id: `${sigla}${i + 1}`, luogo, tipo, testo, dice, azione, faccia, ...extra }));

export const EVENTI: TestoEvento[] = [
  // ───────────── Scuola
  ...gruppo("scu-r", "scuola", "riuscita", [
    ["Risolve il problema delle mele senza mangiare le mele.", "Erano sette. Lo giuro.", "studiare", "orgoglioso"],
    ["Legge una pagina intera ad alta voce. Applauso.", "C'erano anche le virgole!", "studiare", "orgoglioso"],
    ["Alza la zampa per primo e la risposta è giusta.", "Non me l'aspettavo nemmeno io.", "esultare", "felice"],
    ["Impara dove sta l'Australia. È lontana.", "Troppo lontana per oggi.", "studiare", "felice"],
    ["Prende un bel voto e lo appende sulla schiena.", "Così lo vedono da dietro.", "esultare", "orgoglioso"],
  ]),
  ...gruppo("scu-d", "scuola", "disastro", [
    ["Rovescia l'inchiostro. Ora il banco è blu. Anche lui.", "Mi dona, il blu.", "cadere", "imbarazzato"],
    ["Consegna il disegno di una patata al posto del compito.", "Però è una bella patata.", "studiare", "imbarazzato"],
    ["Si addormenta sul libro e ci lascia l'impronta.", "Stavo leggendo con la fronte.", "dormire", "assonnato"],
    ["Fa cadere la libreria. Tutta. Lentamente.", "Ora sono in ordine di caduta.", "crollo", "spaventato"],
    ["Alla domanda «quanto fa due più due» risponde «giovedì».", "Era quasi giusto.", "studiare", "imbarazzato"],
  ]),
  // ───────────── Ristorante
  ...gruppo("ris-r", "ristorante", "riuscita", [
    ["Prepara una frittata tonda. Tonda davvero.", "Ho usato la zampa come compasso.", "cucinare", "orgoglioso"],
    ["La sua zuppa piace a tutti, perfino al cuoco.", "Il segreto è la zuppa.", "cucinare", "felice"],
    ["Gira la crespella al volo e la riprende. Quasi tutta.", "Il resto è decorazione.", "cucinare", "orgoglioso"],
    ["Impasta il pane e non ci resta attaccato.", "Oggi il pane sono io che lo faccio.", "cucinare", "felice"],
    ["Un cliente chiede il bis. E poi il tris.", "Ditelo ancora, più forte.", "esultare", "orgoglioso"],
  ]),
  ...gruppo("ris-d", "ristorante", "disastro", [
    ["Brucia la zuppa. Non sapevamo che la zuppa bruciasse.", "È affumicata. È chic.", "bruciare", "spaventato"],
    ["Scambia il sale con lo zucchero. E poi di nuovo.", "Così si annullano, no?", "cucinare", "imbarazzato"],
    ["Il soufflé si sgonfia appena lo guarda.", "Ha un carattere difficile.", "bruciare", "triste"],
    ["Scivola sulla farina e arriva in sala da solo.", "Il vostro cameriere, signori.", "cadere", "imbarazzato"],
    ["La torta esce dal forno a forma di forno.", "Tecnicamente ha funzionato.", "bruciare", "imbarazzato"],
  ]),
  // ───────────── Officina
  ...gruppo("off-r", "officina", "riuscita", [
    ["Costruisce uno sgabello con ben tre gambe su tre.", "Sedetevi. Piano, però.", "costruire", "orgoglioso"],
    ["Pianta un chiodo dritto al primo colpo.", "Lo lascio lì per ricordo.", "costruire", "felice"],
    ["Ripara una carriola che ora va perfino in avanti.", "Prima era timida.", "costruire", "orgoglioso"],
    ["Monta una mensola. È in bolla. Lui si commuove.", "Guardate che orizzonte.", "esultare", "orgoglioso"],
    ["Aggiusta la porta che cigola. Adesso canta.", "Era solo stonata.", "costruire", "felice"],
  ]),
  ...gruppo("off-d", "officina", "disastro", [
    ["Lo scaffale crolla appena dice «fatto».", "Fatto… a pezzi.", "crollo", "spaventato"],
    ["Si incolla una zampa al tavolo. Poi l'altra.", "Io e il tavolo siamo una squadra.", "costruire", "imbarazzato"],
    ["Avanzano quattro viti. Dovevano essere importanti.", "Erano in omaggio.", "crollo", "imbarazzato"],
    ["Inciampa nella cassetta degli attrezzi. Tutta la cassetta.", "Ho trovato il cacciavite!", "cadere", "triste"],
    ["Sega il ramo su cui ha appoggiato la merenda.", "Addio, panino.", "crollo", "triste"],
  ]),
  // ───────────── Orto
  ...gruppo("ort-r", "orto", "riuscita", [
    ["La sua carota cresce dritta come una carota.", "L'ho incoraggiata ogni giorno.", "piantare", "orgoglioso"],
    ["Raccoglie sei pomodori e ne porta a casa ben due.", "Gli altri erano… acerbi. Sì.", "piantare", "felice"],
    ["Convince una lumaca a cambiare insalata.", "È bastato parlarne.", "piantare", "felice"],
    ["Il suo girasole è più alto di lui. Lo saluta ogni mattina.", "Buongiorno, signor Giallo.", "esultare", "felice"],
    ["Zappa una fila perfetta. O quasi: è una bella curva.", "Le carote amano le curve.", "piantare", "orgoglioso"],
  ]),
  ...gruppo("ort-d", "orto", "disastro", [
    ["Annaffia con cura un sasso per mezz'ora.", "Era un seme molto grande.", "piantare", "imbarazzato"],
    ["Scivola nel fango e viene scambiato per una patata.", "Mi hanno quasi raccolto.", "cadere", "imbarazzato"],
    ["Strappa le erbacce. Erano il basilico.", "Profumavano troppo, infatti.", "piantare", "triste"],
    ["Litiga con il tubo dell'acqua. Vince il tubo.", "Mi ha preso alle spalle.", "cadere", "arrabbiato"],
    ["Pianta i semi al contrario. Cresceranno in cantina.", "Sorpresa per le talpe.", "piantare", "imbarazzato"],
  ]),
  // ───────────── Teatro
  ...gruppo("tea-r", "teatro", "riuscita", [
    ["Suona tre note di fila. Sono quelle giuste.", "Do, re e… quell'altra!", "suonare", "orgoglioso"],
    ["Canta così bene che il sipario si commuove.", "Era vento, ma grazie.", "suonare", "felice"],
    ["Balla sul palco e non cade dal palco.", "Ho contato i passi. Tutti e due.", "ballare", "orgoglioso"],
    ["Il pubblico chiede il bis. Il pubblico è una zia.", "Una zia molto esigente.", "esultare", "felice"],
    ["Accorda la chitarra e nessuno si tappa le orecchie.", "Progressi enormi.", "suonare", "felice"],
  ]),
  ...gruppo("tea-d", "teatro", "disastro", [
    ["La nota alta rompe un bicchiere. In un'altra stanza.", "Era già stanco, quel bicchiere.", "suonare", "imbarazzato"],
    ["Entra in scena, si inchina e cade in buca.", "Ciao, orchestra.", "cadere", "imbarazzato"],
    ["Dimentica le parole e canta la lista della spesa.", "Uova, latte, amoreee.", "suonare", "imbarazzato"],
    ["Il tamburo rotola via e lui lo insegue suonando.", "Musica in movimento!", "correre", "spaventato"],
    ["Resta impigliato nel sipario fino all'intervallo.", "Recitavo una tenda.", "crollo", "imbarazzato"],
  ]),
  // ───────────── Campo sportivo
  ...gruppo("cam-r", "campo", "riuscita", [
    ["Segna un gol. Nella porta giusta, stavolta.", "L'ho guardata bene, prima.", "esultare", "orgoglioso"],
    ["Corre un giro intero senza sedersi.", "Mi siedo adesso. Per sempre.", "correre", "felice"],
    ["Salta l'ostacolo più basso con enorme eleganza.", "Era alto, dal mio punto di vista.", "correre", "orgoglioso"],
    ["Para un tiro con la pancia. Tecnica personale.", "Difesa morbida.", "esultare", "orgoglioso"],
    ["Fa una capriola e finisce in piedi. Sorpresa generale.", "Anche mia.", "correre", "felice"],
  ]),
  ...gruppo("cam-d", "campo", "disastro", [
    ["Tira in porta e colpisce il venditore di gelati.", "Assist al limone.", "cadere", "spaventato"],
    ["Parte prima del via e arriva dopo tutti.", "Ho fatto più strada, quindi.", "correre", "imbarazzato"],
    ["Inciampa nella linea di fondo. È dipinta.", "Sporgeva.", "cadere", "imbarazzato"],
    ["Insegue la palla fuori dal campo, poi dalla città.", "Era una palla convinta.", "correre", "triste"],
    ["Resta appeso alla rete come un pesce peloso.", "Mi avete pescato.", "cadere", "imbarazzato"],
  ]),
  // ───────────── Supermercato
  ...gruppo("sup-r", "supermercato", "riuscita", [
    ["Impila le scatole di fagioli. La torre regge.", "Nessuno respiri.", "lavorare", "orgoglioso"],
    ["Sistema tutti i carrelli in fila. Fischia pure.", "Trenino in partenza!", "lavorare", "felice"],
    ["Alla cassa dà il resto giusto. Due volte.", "La seconda era per sicurezza.", "lavorare", "orgoglioso"],
    ["Trova il formaggio che tutti cercavano da martedì.", "Era dietro al formaggio.", "lavorare", "felice"],
    ["Il direttore gli dice «bravo» e gli dà la mancia.", "Bravo! L'avete sentito?", "esultare", "orgoglioso"],
  ]),
  ...gruppo("sup-d", "supermercato", "disastro", [
    ["Prende la scatola in basso. La piramide non approva.", "Mi serviva proprio quella.", "crollo", "spaventato"],
    ["Mette il prezzo alla signora invece che al melone.", "In offerta speciale.", "lavorare", "imbarazzato"],
    ["Scivola su una banana. Era davvero una banana.", "Pensavo fosse una leggenda.", "cadere", "imbarazzato"],
    ["Si chiude nel reparto surgelati e ne esce croccante.", "B-b-buongiorno.", "lavorare", "spaventato"],
    ["Assaggia i biscotti «per controllo». Tutti.", "Sono a norma.", "lavorare", "imbarazzato", { tratto: "goloso" }],
  ]),
  // ───────────── Amicizia
  ...gruppo("inc-", "ovunque", "amicizia", [
    ["Conosce {altro}: si salutano tre volte per sicurezza.", "Ciao! Ciao. Ciao?", "salutare", "felice", { prima: true }],
    ["Si presenta a {altro} e sbaglia il proprio nome.", "Ce l'avevo sulla punta.", "salutare", "imbarazzato", { prima: true }],
    ["{altro} gli chiede l'ora. Parlano fino al tramonto.", "Comunque non ho l'orologio.", "parlare", "felice", { prima: true }],
    ["Urta {altro} girando l'angolo. Ridono tutti e due.", "Morbido, l'angolo.", "salutare", "felice", { prima: true }],
    ["Scopre che {altro} colleziona sassi. Anche lui, da adesso.", "Questo somiglia a me!", "parlare", "felice", { prima: true }],
    ["Fa un inchino a {altro}. {altro} fa un inchino. Non finisce più.", "Prego. No, prego.", "salutare", "felice", { prima: true }],
  ]),
  ...gruppo("ami-o", "ovunque", "amicizia", [
    ["Lui e {altro} inventano un saluto segreto. Dura quattro minuti.", "Zampa, giro, naso…", "salutare", "felice"],
    ["Divide la merenda con {altro}. Quasi a metà.", "La metà grande è la tua. Quasi.", "abbracciare", "felice"],
    ["{altro} gli racconta un segreto. Lui ne racconta tre.", "Ops.", "parlare", "felice"],
    ["Ride con {altro} finché nessuno ricorda perché.", "Aspetta, aspetta… no, niente.", "esultare", "felice"],
    ["Aiuta {altro} a cercare gli occhiali. Li aveva addosso.", "Erano mimetizzati.", "parlare", "felice"],
    ["Abbraccia {altro}. Il pelo si annoda. Restano lì.", "Tra poco ci sciogliamo.", "abbracciare", "felice"],
    ["Balla con {altro} una musica che sentono solo loro.", "Senti che ritmo.", "ballare", "felice"],
    ["{altro} gli tiene il posto. È la cosa più bella del giorno.", "Per me? Un posto intero?", "abbracciare", "felice"],
  ]),
  ...gruppo("ami-l", "scuola", "amicizia", [
    ["Passa un bigliettino a {altro}. C'è scritto «ciao».", "Ha risposto «ciao»!", "parlare", "felice"],
    ["Studia con {altro}. Imparano soprattutto a ridacchiare.", "Shhh. Ihih. Shhh.", "studiare", "felice"],
  ]),
  ...gruppo("ami-r", "ristorante", "amicizia", [
    ["Assaggia il piatto di {altro} con la zampa. Bene accetto.", "Manca il dolce. Lo porto io.", "cucinare", "felice"],
    ["Fa con {altro} la gara dello spaghetto più lungo.", "Il mio arriva fino a domani.", "ballare", "felice"],
  ]),
  ...gruppo("ami-f", "officina", "amicizia", [["Costruisce con {altro} un ponte per formiche.", "Pedaggio: una briciola.", "costruire", "felice"]]),
  ...gruppo("ami-g", "orto", "amicizia", [["Dà un nome a ogni zucchina insieme a {altro}.", "Questa è Loredana.", "piantare", "felice"]]),
  ...gruppo("ami-t", "teatro", "amicizia", [["Improvvisa un duetto con {altro}. Il gatto applaude.", "Lo sapevo che capiva.", "suonare", "felice"]]),
  ...gruppo("ami-c", "campo", "amicizia", [["Fa squadra con {altro}. Perdono, ma benissimo.", "Dodici a zero. Che emozione.", "esultare", "felice"]]),
  ...gruppo("ami-s", "supermercato", "amicizia", [["Fa un giro nel carrello spinto da {altro}. Uno solo. Sette.", "Ancora! Più piano. Ancora!", "ballare", "felice"]]),
  ...gruppo("ami-p", "piazza", "amicizia", [
    ["Guarda le nuvole con {altro}. Una sembra una nuvola.", "Identica!", "parlare", "felice"],
    ["Fa i tuffi delle foglie con {altro} vicino alla fontana.", "Otto e mezzo, per lo stile.", "ballare", "felice"],
  ]),
  ...gruppo("ami-h", "casa", "amicizia", [
    ["{altro} passa a trovarlo e si ferma finché finiscono i biscotti.", "Torna. Portane altri.", "abbracciare", "felice"],
    ["Mostra casa a {altro}. Il giro dura nove secondi.", "E qui… siamo di nuovo qui.", "parlare", "orgoglioso"],
  ]),
  ...gruppo("ami-x", "ovunque", "amicizia", [
    ["Regala a {altro} il suo sasso preferito.", "Trattalo bene. Si chiama Gino.", "regalare", "felice", { tratto: "generoso" }],
    ["Raccoglie un fiore per {altro} e arrossisce fino alla coda.", "È caduto. Da solo. Per te.", "regalare", "imbarazzato", { tratto: "romantico" }],
    ["Aspetta {altro} sotto il sole per non rompere la promessa.", "Avevo detto che c'ero.", "abbracciare", "orgoglioso", { tratto: "leale" }],
    ["Chiede a {altro} se il pelo gli sta bene. Undici volte.", "Anche da questo lato?", "parlare", "felice", { tratto: "vanitoso" }],
    ["Sfida {altro} a chi resta serio più a lungo. Pareggio: zero secondi.", "Rivincita!", "esultare", "felice", { tratto: "competitivo" }],
  ]),
  // ───────────── Litigio
  ...gruppo("lit-o", "ovunque", "litigio", [
    ["Discute con {altro} su chi è arrivato prima. Nessuno dei due.", "Io c'ero già ieri!", "litigare", "arrabbiato"],
    ["{altro} gli pesta la coda. La coda non perdona.", "Aveva la precedenza!", "litigare", "arrabbiato"],
    ["Litiga con {altro} per un bastone. Il parco ne ha mille.", "Ma quello era LUI.", "litigare", "arrabbiato"],
    ["Dice a {altro} che canta come una porta. {altro} sbatte la porta.", "Vedi? Uguale.", "litigare", "arrabbiato"],
    ["{altro} ride del suo pelo. Il pelo si offende per primo.", "È volume naturale!", "litigare", "triste"],
    ["Lui e {altro} si tengono il muso. Letteralmente.", "Lascia prima tu.", "litigare", "arrabbiato"],
    ["Finisce per sbaglio la merenda di {altro}. Per sbaglio due volte.", "Pensavo fosse infinita.", "litigare", "imbarazzato"],
  ]),
  ...gruppo("lit-l", "scuola", "litigio", [["Accusa {altro} di aver copiato. Avevano sbagliato uguale.", "Il MIO errore!", "litigare", "arrabbiato"]]),
  ...gruppo("lit-r", "ristorante", "litigio", [["Guerra di purè con {altro}. Il purè ha perso.", "Ha cominciato il contorno.", "litigare", "arrabbiato"]]),
  ...gruppo("lit-f", "officina", "litigio", [["Contende il martello a {altro}. Il tavolo fa da arbitro.", "Fallo! Fallo del martello!", "litigare", "arrabbiato"]]),
  ...gruppo("lit-g", "orto", "litigio", [["Annaffia {altro}. Dice che sembrava secco.", "Stavi appassendo.", "litigare", "arrabbiato"]]),
  ...gruppo("lit-t", "teatro", "litigio", [["Spinge {altro} per stare al centro del palco.", "Il centro è dove sono io.", "litigare", "arrabbiato"]]),
  ...gruppo("lit-c", "campo", "litigio", [["Protesta con {altro} per un fuorigioco. Giocavano a carte.", "Era netto!", "litigare", "arrabbiato"]]),
  ...gruppo("lit-s", "supermercato", "litigio", [["Scontro di carrelli con {altro} in corsia tre.", "Io venivo da destra.", "litigare", "arrabbiato"]]),
  ...gruppo("lit-p", "piazza", "litigio", [["Litiga con {altro} per la panchina. È lunga quattro metri.", "Ma questo è il lato buono.", "litigare", "arrabbiato"]]),
  ...gruppo("lit-h", "casa", "litigio", [["{altro} critica le tende. Lui non ha tende.", "Appunto! Che ne sai?", "litigare", "arrabbiato"]]),
  ...gruppo("lit-x", "ovunque", "litigio", [
    ["Vede {altro} ridere con qualcun altro e gonfia il pelo.", "Non sono geloso. Sono gonfio.", "litigare", "arrabbiato", { tratto: "geloso" }],
    ["{altro} dice «ciao» invece di «ciao!». Offesa gravissima.", "Mancava il punto esclamativo.", "litigare", "triste", { tratto: "permaloso" }],
    ["Racconta a {altro} una bugia minuscola. Diventa enorme.", "E poi il drago… no, aspetta.", "litigare", "spaventato", { tratto: "bugiardo" }],
    ["Si lamenta di {altro}, del sole e dell'ombra. In quest'ordine.", "E non ho finito.", "litigare", "arrabbiato", { tratto: "brontolone" }],
    ["Non cede il passo a {altro}. Stanno fermi quaranta minuti.", "Ho tutto il giorno.", "litigare", "arrabbiato", { tratto: "testardo" }],
    ["Perde a sassolino contro {altro} e pretende il video.", "La mia zampa era dentro!", "litigare", "arrabbiato", { tratto: "competitivo" }],
  ]),
  // ───────────── Solitudine
  ...gruppo("sol-o", "ovunque", "solitudine", [
    ["Vorrebbe salutare, ma saluta solo il suo zaino.", "Ciao, zaino.", "solo", "triste"],
    ["Mangia da solo e lascia un posto libero. Per ogni evenienza.", "È occupato. Forse.", "solo", "triste"],
    ["Si nasconde dietro un albero più stretto di lui.", "Non mi vede nessuno.", "solo", "spaventato"],
    ["Prepara una frase da dire. La dice a un piccione.", "È andata benino.", "solo", "imbarazzato"],
    ["Guarda gli altri giocare e tiene il punteggio.", "Vinco io a guardare.", "solo", "triste"],
  ]),
  ...gruppo("sol-p", "piazza", "solitudine", [
    ["Lancia una monetina nella fontana e desidera compagnia.", "Rivoglio la monetina.", "solo", "triste"],
    ["Fa due chiacchiere con la statua. Ascolta benissimo.", "Finalmente qualcuno che tace.", "solo", "neutro"],
  ]),
  ...gruppo("sol-h", "casa", "solitudine", [
    ["Fa un pisolino e sogna di fare un pisolino.", "Stanchissimo, anche lì.", "dormire", "assonnato"],
    ["Conta i peli della coda. Perde il conto al nove.", "Ricomincio.", "solo", "neutro"],
    ["Riordina casa spostando tutto da sinistra a destra.", "Domani al contrario.", "dormire", "assonnato"],
    ["Guarda fuori dalla finestra con aria profonda.", "Penso. A niente, ma penso.", "solo", "neutro"],
  ]),
  ...gruppo("sol-x", "ovunque", "solitudine", [
    ["Scrive una poesia triste. Fa rima con «prosciutto».", "Tutto. Lutto. Prosciutto.", "solo", "triste", { tratto: "romantico" }],
    ["Borbotta contro un lampione. Il lampione non replica.", "Ecco. Bravo. Zitto.", "solo", "arrabbiato", { tratto: "brontolone" }],
  ]),
  // ───────────── Pace
  ...gruppo("pac-", "ovunque", "pace", [
    ["Fa pace con {altro}. Nessuno ricorda chi aveva torto.", "Tu. Cioè, noi.", "abbracciare", "felice"],
    ["Chiede scusa a {altro} parlando al pavimento. Vale lo stesso.", "Scusa, pavimento. E {altro}.", "abbracciare", "imbarazzato"],
    ["Porta a {altro} mezza mela di pace. L'altra era buona.", "Il pensiero è intero.", "regalare", "imbarazzato"],
    ["{altro} fa il primo passo. Lui fa il secondo. Inciampano.", "Pace. Ahia. Pace.", "abbracciare", "felice"],
    ["Firma con {altro} un trattato di pace con le impronte.", "Articolo uno: merenda.", "abbracciare", "orgoglioso"],
    ["Dice «hai ragione» a {altro}. Gli esce con un colpo di tosse.", "Hai rag-coff-ione.", "parlare", "imbarazzato", { tratto: "testardo" }],
  ]),
  // ───────────── Sorpresa
  ...gruppo("sor-o", "ovunque", "sorpresa", [
    ["Trova una moneta per terra e la saluta prima di raccoglierla.", "Vieni con me, piccola.", "sorpresa", "felice", { monete: 2 }],
    ["Una farfalla gli si posa sul naso. Non respira per un minuto.", "…", "sorpresa", "felice"],
    ["Un cane enorme gli lecca la faccia. Nuova pettinatura.", "Gratis!", "sorpresa", "spaventato"],
    ["Trova un ombrello. Subito dopo smette di piovere.", "L'ho spaventata io.", "sorpresa", "felice"],
  ]),
  ...gruppo("sor-p", "piazza", "sorpresa", [
    ["La banda passa in piazza e lui la dirige senza permesso.", "Più tromba! Meno tromba!", "ballare", "orgoglioso"],
    ["Vince un palloncino. Il palloncino quasi vince lui.", "Pesavo poco, stamattina.", "sorpresa", "felice"],
    ["Un turista gli fa una foto. Lui ne chiede altre venti.", "Questo è il profilo buono.", "esultare", "orgoglioso", { tratto: "vanitoso" }],
  ]),
  ...gruppo("sor-h", "casa", "sorpresa", [
    ["Trova un biscotto dimenticato. Festa nazionale.", "Annata eccellente.", "esultare", "felice"],
    ["Una lumaca si trasferisce da lui. Paga l'affitto in bava.", "È puntuale, però.", "sorpresa", "felice"],
  ]),
  ...gruppo("sor-x", "ovunque", "sorpresa", [
    ["Cerca la strada giusta e scopre una scorciatoia sbagliata.", "Panoramica, però.", "sorpresa", "imbarazzato", { tratto: "distratto" }],
    ["Perde il cappello che non aveva e ritrova una moneta.", "Conviene, essere me.", "sorpresa", "felice", { tratto: "distratto", monete: 5 }],
  ]),
];

/** Testi usati per i casi speciali decisi dalla simulazione. */
type Speciale = { testo: string; dice: string; azione: Azione; faccia: Espressione };
const sp = (azione: Azione, faccia: Espressione, ...righe: [testo: string, dice: string][]): Speciale[] =>
  righe.map(([testo, dice]) => ({ testo, dice, azione, faccia }));

export const SPECIALI = {
  lezione: sp("parlare", "orgoglioso",
    ["{altro} gli insegna un trucco di {abilita}. Funziona davvero.", "Ah! Era dall'altra parte."],
    ["{altro} gli mostra come si fa. {abilita} ora fa meno paura.", "Rifallo. Più lento. Più lento."],
    ["Copia i gesti di {altro} uno per uno. Anche lo starnuto.", "Lo starnuto è fondamentale."]),
  opera: sp("esultare", "orgoglioso", ["Crea «{opera}» e la firma due volte.", "Non toccare. Guardare."]),
  riprova: sp("esultare", "orgoglioso",
    ["Sbaglia, sbuffa e ci riprova. La seconda volta riesce.", "Visto? Bastava insistere."],
    ["Al primo colpo niente. Al secondo il mondo si arrende.", "Ho più pazienza io di lui."],
    ["Dice «non è possibile», poi lo rende possibile.", "Avevo torto io. Cioè ragione."],
    ["Cade, si rialza e ricomincia prima di essersi rialzato.", "Il pavimento lo conosco già."]),
  bugiaCreduta: sp("parlare", "imbarazzato",
    ["Dà la colpa del disastro al vento. Ci credono tutti.", "Un vento con le mani."],
    ["Dice che era già così. Annuiscono. Annuisce anche lui.", "Antichissimo, questo buco."],
    ["Racconta di un procione misterioso. Parte una ricerca.", "Alto così. Baffi. Colpevole."]),
  bugiaScoperta: sp("parlare", "spaventato",
    ["Dà la colpa del disastro al vento. Erano al chiuso.", "Uno spiffero forte."],
    ["Giura che non è stato lui. Ha ancora il coperchio in testa.", "Quale coperchio?"],
    ["Accusa la propria ombra. L'ombra lo indica.", "Traditrice."]),
  gelosia: sp("solo", "imbarazzato",
    ["{altro} lo vede ridere con {terzo} e si volta dall'altra parte.", "Ehi! C'è posto per tutti."],
    ["{altro} conta quante volte saluta {terzo}. Quattro. Troppe.", "Una era per il cane."],
    ["{altro} si siede tra lui e {terzo}. Senza sedia.", "Comodi, vero?"]),
  invito: sp("abbracciare", "orgoglioso",
    ["In città parlano bene di lui: {altro} lo invita a merenda.", "Famoso E sazio."],
    ["{altro} gli tiene il posto più bello. Dice che è un onore.", "Il posto vicino ai biscotti!"],
    ["{altro} vuole presentarlo a tutti. A tutti tutti.", "Piacere. Piacere. Piacere. Fame."]),
  riposo: sp("dormire", "assonnato",
    ["Si riposa sul serio. Senza fare finta.", "Zzz… cioè, sì."],
    ["Dorme così profondo che russa in due lingue.", "Zzz. Zzzoui."],
    ["Si appoggia un attimo. L'attimo dura due ore.", "Che ore sono? Che anno è?"],
    ["Si arrotola come una ciambella e sparisce nel pelo.", "Non ci sono."]),
} satisfies Record<string, Speciale[]>;
