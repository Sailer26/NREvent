import type { Abilita, Asse, Azione, Espressione, LuogoId } from "../sim/tipi";

/**
 * Storie a puntate: tre capitoli, uno al giorno, con un bivio ogni mattina.
 * {nome} = il mio pelosetto, {altro} = il compagno coinvolto.
 * Se la scelta riesce, la storia si sposta verso il primo finale (prima scelta) o il secondo (seconda scelta).
 * Se non riesce, si va verso il terzo: il finale storto, che vale quanto gli altri.
 * "conta" dice cosa serve per riuscire. Con il meno davanti serve il lato opposto: "-gentile" premia gli scontrosi.
 */
export type Conta = Asse | `-${Asse}` | Abilita;
export type EsitoTrama = [testo: string, dice: string, azione: Azione, faccia: Espressione];
export interface SceltaTrama {
  testo: string;
  conta: Conta;
  si: EsitoTrama;
  no: EsitoTrama;
}
export interface Capitolo {
  titolo: string;
  luogo: LuogoId;
  testo: string;
  /** Il compagno è in scena. */
  con?: boolean;
  scelte: [SceltaTrama, SceltaTrama];
}
export interface Finale {
  titolo: string;
  /** Il soprannome che si porta dietro. */
  soprannome: string;
  testo: string;
  dice: string;
  azione: Azione;
  monete: number;
  fama: number;
  relazione: number;
}
export interface TramaDef {
  id: string;
  titolo: string;
  /** Chi è {altro}: un amico, uno con cui va male, oppure chi capita. */
  cast: "amico" | "rivale" | "chiunque";
  capitoli: [Capitolo, Capitolo, Capitolo];
  finali: [Finale, Finale, Finale];
}

const s = (testo: string, conta: Conta, si: EsitoTrama, no: EsitoTrama): SceltaTrama => ({ testo, conta, si, no });
const f = (titolo: string, soprannome: string, testo: string, dice: string, azione: Azione, monete: number, fama: number, relazione: number): Finale =>
  ({ titolo, soprannome, testo, dice, azione, monete, fama, relazione });

export const TRAME: TramaDef[] = [
  {
    id: "calzini", titolo: "Il ladro di calzini", cast: "chiunque",
    capitoli: [
      {
        titolo: "Manca un calzino", luogo: "piazza", testo: "In città spariscono i calzini. Uno per paio, sempre il sinistro. {altro} gira con un piede nudo e lo sguardo di chi ha visto tutto.", con: true,
        scelte: [
          s("Cerca indizi con la lente", "curioso", ["Trova un filo di lana. Lo segue per tutta la piazza.", "Il filo non mente mai.", "sorpresa", "orgoglioso"], ["Segue un filo di lana. Era del suo maglione.", "Ho freddo e un sospetto.", "cadere", "imbarazzato"]),
          s("Consola {altro} e ascoltalo", "gentile", ["{altro} si confida: ha visto un'ombra con sei zampe.", "Sei zampe. Tre calzini.", "parlare", "spaventato"], ["Consola {altro}, ma dal piede sbagliato.", "Quello col calzino stava bene.", "parlare", "imbarazzato"]),
        ],
      },
      {
        titolo: "L'esca", luogo: "supermercato", testo: "Il ladro colpisce al supermercato: scaffale dei calzini, vuoto a metà. Serve un'idea prima che passi ai guanti.",
        scelte: [
          s("Costruisci una trappola con le scatole", "costruzione", ["La trappola scatta. Dentro c'è un biglietto: «Scusate».", "Un ladro educato.", "costruire", "orgoglioso"], ["La trappola scatta. Dentro c'è lui.", "Funziona. Purtroppo.", "crollo", "imbarazzato"]),
          s("Lascia un calzino in regalo e aspetta", "sereno", ["Aspetta tre ore. Qualcuno prende il calzino e lascia una noce.", "È uno scambio, allora.", "solo", "felice"], ["Si addormenta. Si sveglia senza calzino e senza noce.", "Mi ha rimboccato la coda.", "dormire", "assonnato"]),
        ],
      },
      {
        titolo: "La tana", luogo: "orto", testo: "Le tracce portano sotto la serra. Si sente russare. {altro} arriva con una torcia e nessuna intenzione di entrare per primo.", con: true,
        scelte: [
          s("Entra e accendi la luce", "curioso", ["Sotto la serra c'è un nido di calzini, con dentro sei ricci.", "Dormono al caldo. Al nostro.", "sorpresa", "felice"], ["Entra di corsa. La tana era più corta.", "Ho trovato il fondo.", "cadere", "imbarazzato"]),
          s("Bussa e chiedi permesso", "gentile", ["Un riccio apre. Offre il tè in un calzino.", "Sa un po' di piede.", "regalare", "felice"], ["Bussa così piano che bussa per un'ora.", "Forse non c'è nessuno.", "solo", "imbarazzato"]),
        ],
      },
    ],
    finali: [
      f("Caso chiuso", "il detective", "Restituisce i calzini e la città gli dà una medaglia. È un bottone.", "Un bottone d'onore.", "esultare", 45, 8, 4),
      f("Il patto dei calzini", "l'amico dei ricci", "Ogni famiglia regala un calzino. I ricci ringraziano in noci.", "Nessuno ha più freddo.", "abbracciare", 20, 6, 12),
      f("Tutti a piedi nudi", "Piede Nudo", "Il caso resta aperto. Però girare senza calzini va di moda.", "L'ho lanciata io.", "ballare", 35, 3, 8),
    ],
  },
  {
    id: "stella", titolo: "La stella caduta", cast: "amico",
    capitoli: [
      {
        titolo: "Qualcosa brilla", luogo: "orto", testo: "Stanotte qualcosa è caduto nell'orto, tra le zucchine. Brilla. Fa «plin» se lo tocchi.",
        scelte: [
          s("Studia la stella, con metodo", "diligente", ["Prende nota di tutto. La stella fa «plin» in do maggiore.", "Pagina uno: plin.", "studiare", "orgoglioso"], ["Prende appunti sulla stella. Letteralmente sopra.", "Adesso brilla di blu.", "studiare", "imbarazzato"]),
          s("Coprila con una coperta", "gentile", ["Le rimbocca la coperta. La stella smette di tremare.", "Aveva solo freddo.", "abbracciare", "felice"], ["La coperta prende fuoco. Poco. Ma lo prende.", "Era una stella, in effetti.", "bruciare", "spaventato"]),
        ],
      },
      {
        titolo: "La voce si sparge", luogo: "piazza", testo: "Tutti vogliono vederla. {altro} propone di vendere i biglietti. La stella, intanto, è un po' più pallida.", con: true,
        scelte: [
          s("Organizza una mostra, in fila per due", "diligente", ["La fila arriva alla fontana. Tutti dicono «ooh» a turno.", "Un «ooh» a testa.", "lavorare", "orgoglioso"], ["La fila gira su se stessa. Nessuno sa dove comincia.", "Io sono il ventesimo e il primo.", "cadere", "imbarazzato"]),
          s("Nascondila e di' che era una lampadina", "-socievole", ["Ci credono tutti. {altro} gli strizza l'occhio.", "Che bella lampadina.", "parlare", "felice"], ["Dice «lampadina». La stella fa «plin», offesa.", "Una lampadina permalosa.", "parlare", "imbarazzato"]),
        ],
      },
      {
        titolo: "Vuole tornare su", luogo: "campo", testo: "La stella guarda in alto tutto il giorno. {altro} ha portato un elastico enorme. Forse è un'idea.", con: true,
        scelte: [
          s("Chiedile di restare in città", "socievole", ["La stella ci pensa e fa «plin» due volte. Vuol dire sì.", "Due plin sono un sì.", "esultare", "felice"], ["Le fa un discorso lungo. La stella si addormenta.", "Ero arrivato al bello.", "parlare", "assonnato"]),
          s("Lanciala con l'elastico", "sport", ["Tira, prende la mira e la lancia. Su, su, su.", "Ciao, plin.", "correre", "orgoglioso"], ["L'elastico lancia lui. La stella resta a guardare.", "Da qui si vede casa.", "cadere", "spaventato"]),
        ],
      },
    ],
    finali: [
      f("Il lampione speciale", "il guardiano della stella", "La stella va ad abitare in un lampione. Paga l'affitto in luce.", "È la mia vicina.", "esultare", 40, 7, 5),
      f("Una luce in più", "il lanciastelle", "Ora c'è una stella nuova. Ogni sera fa l'occhiolino a lui.", "Plin anche a te.", "salutare", 18, 6, 12),
      f("La stella pendolare", "Plin", "La stella va e viene. Ha preso l'abbonamento al suo elastico.", "Torna per cena.", "ballare", 32, 4, 8),
    ],
  },
  {
    id: "band", titolo: "La band", cast: "amico",
    capitoli: [
      {
        titolo: "Serve un nome", luogo: "teatro", testo: "{altro} vuole fondare una band. Ha già il poster. Mancano le canzoni, gli strumenti e il nome.", con: true,
        scelte: [
          s("Proponi una ballata lenta", "sereno", ["Suonano pianissimo. Una signora si commuove e una dorme.", "Entrambe hanno applaudito.", "suonare", "felice"], ["La ballata è così lenta che si ferma.", "Era la pausa. Credo.", "suonare", "assonnato"]),
          s("Proponi di fare tantissimo rumore", "-sereno", ["Il rumore piace. Trema anche il lampadario, ma a tempo.", "Il lampadario è dei nostri.", "ballare", "orgoglioso"], ["Il rumore arriva prima di loro.", "Si è rotto il silenzio.", "crollo", "imbarazzato"]),
        ],
      },
      {
        titolo: "Prove in ritardo", luogo: "officina", testo: "Domani c'è il concerto. {altro} non trova più il ritmo: lo aveva appoggiato da qualche parte.", con: true,
        scelte: [
          s("Ripetete finché viene bene", "diligente", ["Alla ventesima volta è perfetta. Alla ventunesima, di più.", "Ancora una. Per sicurezza.", "suonare", "orgoglioso"], ["Alla ventesima volta è uguale alla prima.", "Però siamo costanti.", "suonare", "imbarazzato"]),
          s("Costruisci uno strumento mai visto", "costruzione", ["Nasce il trombaraffo: metà tromba, metà innaffiatoio.", "Suona e bagna.", "costruire", "orgoglioso"], ["Lo strumento mai visto resta mai sentito.", "Dentro c'è ancora la vite.", "crollo", "imbarazzato"]),
        ],
      },
      {
        titolo: "Il concerto", luogo: "teatro", testo: "Teatro pieno. {altro} è dietro il sipario, avvolto nel sipario. Non vuole più uscire.", con: true,
        scelte: [
          s("Prendilo per zampa ed entrate insieme", "gentile", ["Entrano insieme. La prima nota è un singhiozzo. Bellissimo.", "Era in scaletta.", "abbracciare", "felice"], ["Entrano insieme, con tutto il sipario.", "Un ingresso avvolgente.", "crollo", "imbarazzato"]),
          s("Buttati da solo con un assolo", "-gentile", ["Assolo di nove minuti. {altro} esce per farlo smettere.", "Ha funzionato, no?", "suonare", "orgoglioso"], ["Assolo di nove minuti. Il pubblico, di due.", "Quelli rimasti erano forti.", "solo", "triste"]),
        ],
      },
    ],
    finali: [
      f("Il disco d'oro", "la voce di velluto", "La ballata finisce su un disco. È una torta, ma rotonda.", "Primo in classifica dolci.", "suonare", 35, 7, 12),
      f("Troppo forte", "il rumoroso", "Li sentono fino al mare. Un pesce chiede il bis.", "Fan subacquei!", "ballare", 50, 9, 2),
      f("La band del silenzio", "il mimo", "Suonano senza strumenti. La critica parla di capolavoro.", "Era un guasto.", "esultare", 38, 5, 8),
    ],
  },
  {
    id: "uovo", titolo: "Un uovo in più", cast: "chiunque",
    capitoli: [
      {
        titolo: "Ha trovato un uovo", luogo: "campo", testo: "C'è un uovo a centrocampo. Non è un pallone: ha già controllato, due volte. {nome} vuole tenerlo.",
        scelte: [
          s("Covalo tu, con pazienza", "sereno", ["Resta seduto tutto il pomeriggio. L'uovo fa «toc».", "Mi ha bussato!", "solo", "felice"], ["Resta seduto tutto il pomeriggio. Accanto all'uovo.", "Mi sembrava freddo.", "solo", "imbarazzato"]),
          s("Cerca sul libro di chi è", "studio", ["Il libro dice: papera, oppure drago. Prepara due cene.", "Meglio essere pronti.", "studiare", "orgoglioso"], ["Legge il libro al contrario. Dice: «orev».", "È un orev.", "studiare", "imbarazzato"]),
        ],
      },
      {
        titolo: "L'uovo ha fame", luogo: "ristorante", testo: "L'uovo trema ogni volta che passa la zuppa. {altro} dice che le uova non mangiano. L'uovo non è d'accordo.", con: true,
        scelte: [
          s("Cucinagli qualcosa di tiepido", "cucina", ["Appoggia l'uovo vicino alla zuppa. L'uovo fa le fusa.", "Gradisce il basilico.", "cucinare", "felice"], ["L'uovo cade nella zuppa. Ne esce rilassato.", "Un bagno. Era un bagno.", "bruciare", "spaventato"]),
          s("Chiedi a tutta la città", "socievole", ["Tutti hanno un'opinione. Una nonna ha anche una sciarpa.", "Ora l'uovo è elegante.", "parlare", "felice"], ["Chiede a tutti. Tutti rispondono «frittata».", "Ho coperto le orecchie all'uovo.", "parlare", "spaventato"]),
        ],
      },
      {
        titolo: "Crac", luogo: "piazza", testo: "L'uovo si apre stasera. Tutta la piazza aspetta. {altro} ha portato i popcorn.", con: true,
        scelte: [
          s("Cantagli una canzone", "musica", ["Alla seconda strofa, crac. Esce un paperotto che stona con lui.", "Ha il mio orecchio.", "suonare", "felice"], ["Alla seconda strofa l'uovo prova a richiudersi.", "Allora fischio.", "suonare", "imbarazzato"]),
          s("Fai spazio e lascialo fare", "gentile", ["Aspetta in silenzio. Il paperotto esce e lo guarda per primo.", "Ciao. Sono qui.", "abbracciare", "felice"], ["Fa spazio, indietreggia e finisce nella fontana.", "L'ho visto nascere da sotto.", "cadere", "imbarazzato"]),
        ],
      },
    ],
    finali: [
      f("Papà papera", "papà papera", "Il paperotto lo segue ovunque. Anche in bagno.", "Un po' di privacy, Qua.", "correre", 22, 7, 8),
      f("La papera di tutti", "l'amico delle papere", "La città adotta il paperotto. Ha dodici zii e un ufficio.", "È già direttore.", "esultare", 42, 8, 6),
      f("Non era una papera", "il domatore", "Era una tartaruga con molta fantasia. Va bene lo stesso.", "Lento, ma mio.", "abbracciare", 34, 4, 10),
    ],
  },
  {
    id: "sindaco", titolo: "Sindaco per un giorno", cast: "rivale",
    capitoli: [
      {
        titolo: "La candidatura", luogo: "piazza", testo: "La città cerca un sindaco per un giorno. Si candida {altro}. {nome} alza la zampa prima di pensarci.", con: true,
        scelte: [
          s("Prometti merende gratis", "socievole", ["Promette merende per tutti. Applauso con la bocca piena.", "Le pago io? Le pago io.", "parlare", "orgoglioso"], ["Promette merende. Gliele chiedono subito.", "Ho una noce. Dividiamola.", "parlare", "imbarazzato"]),
          s("Smonta le promesse di {altro}", "-gentile", ["Fa una domanda sola: «E chi pulisce?». Silenzio.", "Colpo di scopa.", "litigare", "orgoglioso"], ["Smonta il discorso, poi anche il palco.", "Era tutto collegato.", "crollo", "imbarazzato"]),
        ],
      },
      {
        titolo: "I manifesti", luogo: "scuola", testo: "I manifesti di {altro} sono ovunque, anche sul gatto. Resta un giorno di campagna.",
        scelte: [
          s("Scrivi un programma serio", "studio", ["Il programma ha un solo punto. Ma è un bel punto.", "Punto.", "studiare", "orgoglioso"], ["Il programma ha 90 punti. Il primo è «dormire».", "Mi sono fermato lì.", "dormire", "assonnato"]),
          s("Disegna i baffi sui manifesti di {altro}", "-diligente", ["I baffi donano a {altro}. Però tutti ridono con {nome}.", "Baffi onesti.", "lavorare", "felice"], ["Disegna i baffi sul proprio manifesto.", "Adesso sembro mio zio.", "lavorare", "imbarazzato"]),
        ],
      },
      {
        titolo: "Il voto", luogo: "piazza", testo: "Si vota con le castagne. {altro} è nervoso e ne sta mangiando parecchie.", con: true,
        scelte: [
          s("Stringi la zampa a {altro}", "gentile", ["Si stringono la zampa. Restano incollati: castagne.", "Governeremo vicini.", "abbracciare", "felice"], ["Porge la zampa. {altro} ci mette una castagna.", "È un voto?", "salutare", "imbarazzato"]),
          s("Fai un ultimo discorso, urlando", "-sereno", ["Urla «Viva la zuppa!». La piazza esplode.", "Non era nel programma.", "esultare", "orgoglioso"], ["Urla così forte che perde la voce. E il filo.", "...", "parlare", "imbarazzato"]),
        ],
      },
    ],
    finali: [
      f("Il sindaco buono", "il sindaco", "Vince. Prima legge: il pisolino è obbligatorio.", "Firmato. Buonanotte.", "esultare", 38, 12, 6),
      f("Il sindaco tremendo", "il sindaco tremendo", "Vince e mette una tassa sui lunedì. Il lunedì protesta.", "Il lunedì mi deve soldi.", "esultare", 60, 4, 1),
      f("Vince il gatto", "l'oppositore", "Vince il gatto dei manifesti. Governa benissimo.", "Dorme meglio di tutti.", "sorpresa", 32, 5, 14),
    ],
  },
  {
    id: "mappa", titolo: "La mappa del tesoro", cast: "amico",
    capitoli: [
      {
        titolo: "Una mappa nel libro", luogo: "scuola", testo: "Da un vecchio libro cade una mappa. C'è una X, una freccia e una macchia di marmellata che forse è un lago.",
        scelte: [
          s("Decifra la mappa riga per riga", "studio", ["Capisce tutto: la X è a tre passi da «qui».", "Ora serve sapere dov'è qui.", "studiare", "orgoglioso"], ["Decifra la mappa. È la ricetta della marmellata.", "Tesoro di fragole.", "studiare", "imbarazzato"]),
          s("Segui la freccia e basta", "curioso", ["La freccia indica la porta. Fuori ce n'è un'altra!", "Qualcuno ha un pennarello.", "correre", "felice"], ["Segue la freccia. Gira con la mappa. Per un'ora.", "Il nord si muove.", "correre", "imbarazzato"]),
        ],
      },
      {
        titolo: "Lo scavo", luogo: "orto", testo: "La X è nell'orto. {altro} è arrivato con una pala e una domanda: «Facciamo a metà?»", con: true,
        scelte: [
          s("Accetta e scavate insieme", "gentile", ["Scavano in due. Trovano una scatola e un lombrico contento.", "Il lombrico fa a terzi.", "piantare", "felice"], ["Scavano in due, uno di fronte all'altro. Con vigore.", "Ho terra nelle idee.", "crollo", "imbarazzato"]),
          s("Di' che è una buca per i pomodori", "-gentile", ["{altro} ci crede e porta i pomodori. La scatola è sua.", "Bei pomodori, comunque.", "piantare", "orgoglioso"], ["{altro} si siede a guardare i pomodori. Fino a sera.", "Cresceranno. Vai pure.", "piantare", "imbarazzato"]),
        ],
      },
      {
        titolo: "La scatola", luogo: "officina", testo: "La scatola non si apre. Dentro qualcosa fa «clonc». {altro} la scuote come una maraca.", con: true,
        scelte: [
          s("Apri il lucchetto con calma", "costruzione", ["Clic. Il lucchetto si apre e chiede scusa del ritardo.", "Era solo timido.", "costruire", "orgoglioso"], ["Apre il lucchetto. La scatola resta chiusa. Era dipinto.", "Un gran bel dipinto.", "costruire", "imbarazzato"]),
          s("Lanciala e vediamo", "-diligente", ["La lancia. Si apre in volo, con stile.", "Piovono cose!", "correre", "felice"], ["La lancia. Torna indietro.", "Una scatola fedele.", "cadere", "imbarazzato"]),
        ],
      },
    ],
    finali: [
      f("Il museo dei bottoni", "l'archeologo", "Dentro ci sono bottoni antichi. Ora c'è un museo, con la fila.", "Non toccare. Tocca poco.", "esultare", 48, 9, 6),
      f("Ricchi per un giorno", "il pirata", "Dentro ci sono monete vere. Compra un cappello e un'aria furba.", "Arrr. Si dice così?", "ballare", 80, 1, 0),
      f("Il vero tesoro", "il cercatore", "Dentro c'è un biglietto: «Bravi». Se lo dividono a metà.", "Io ho «Bra».", "abbracciare", 18, 5, 16),
    ],
  },
  {
    id: "fantasma", titolo: "Il fantasma del teatro", cast: "chiunque",
    capitoli: [
      {
        titolo: "Rumori dal palco", luogo: "teatro", testo: "Di notte, a teatro, qualcuno applaude. Ma non c'è nessuno. {altro} dice che è un fantasma con buon gusto.", con: true,
        scelte: [
          s("Passa la serata in platea", "curioso", ["Alle otto in punto, clap. Dalla poltrona 13.", "È abbonato!", "sorpresa", "spaventato"], ["Alle otto in punto dorme. Applaudono lui.", "Ho russato in tono.", "dormire", "assonnato"]),
          s("Recita qualcosa per il fantasma", "socievole", ["Recita una poesia. L'applauso arriva prima della fine.", "Un critico severo.", "esultare", "orgoglioso"], ["Recita una poesia. Qualcuno tossisce, dal nulla.", "Tosse d'oltretomba.", "parlare", "imbarazzato"]),
        ],
      },
      {
        titolo: "Una cosa bianca", luogo: "teatro", testo: "Dietro le quinte si muove una cosa bianca. Potrebbe essere un fantasma. Potrebbe essere una tenda. Ha starnutito.",
        scelte: [
          s("Rincorrila", "sport", ["La rincorre fino in soffitta. Sotto il lenzuolo c'è una coda.", "I fantasmi non scodinzolano.", "correre", "orgoglioso"], ["Rincorre la cosa bianca. Era la tenda. La tenda era veloce.", "Mi ha seminato.", "cadere", "imbarazzato"]),
          s("Offrile un fazzoletto", "gentile", ["La cosa bianca ringrazia e si soffia il naso. A lungo.", "Allergia ai velluti.", "regalare", "felice"], ["Offre un fazzoletto. Il fantasma pensa sia un parente.", "Si sono salutati.", "salutare", "imbarazzato"]),
        ],
      },
      {
        titolo: "Giù il lenzuolo", luogo: "teatro", testo: "Stasera il teatro è pieno: tutti vogliono vedere il fantasma. Lui è in un angolo, sotto il lenzuolo, e trema.",
        scelte: [
          s("Svela chi è davanti a tutti", "-gentile", ["Tira il lenzuolo. È il vecchio custode, in calzamaglia.", "Colpo di scena!", "esultare", "orgoglioso"], ["Tira il lenzuolo. Sotto ce n'è un altro. E un altro.", "È una cipolla.", "crollo", "imbarazzato"]),
          s("Mettiti anche tu un lenzuolo", "sereno", ["Ora i fantasmi sono due. Ballano un lentissimo.", "Buu. Con affetto.", "ballare", "felice"], ["Si mette il lenzuolo e non trova più i buchi.", "Buio pesto. Buu lo stesso.", "cadere", "imbarazzato"]),
        ],
      },
    ],
    finali: [
      f("Mistero risolto", "l'acchiappafantasmi", "Il custode voleva solo un pubblico. Ora ha uno spettacolo suo.", "Prima fila, poltrona 13.", "esultare", 46, 9, 4),
      f("Compagnia di fantasmi", "il fantasma gentile", "Nasce lo spettacolo «Buu». Il custode piange sotto il lenzuolo.", "Si vede dalle macchie.", "ballare", 28, 7, 10),
      f("Applausi dal nulla", "il medium", "Il custode va in vacanza. L'applauso alle otto si sente ancora.", "Allora chi è?", "sorpresa", 36, 5, 7),
    ],
  },
  {
    id: "lettera", titolo: "La lettera senza nome", cast: "rivale",
    capitoli: [
      {
        titolo: "Una lettera sotto la porta", luogo: "piazza", testo: "«Vorrei fare pace ma non so come si comincia.» Niente firma, solo un'impronta di zampa. {nome} la rilegge sei volte.",
        scelte: [
          s("Confronta le impronte di tutti", "diligente", ["Misura undici zampe. Una coincide: quella di {altro}.", "Zampa numero sette.", "lavorare", "orgoglioso"], ["Misura undici zampe. Tutte coincidono con la sua.", "Ho usato la mia, di zampa.", "lavorare", "imbarazzato"]),
          s("Rispondi con un cartello in piazza", "socievole", ["Scrive: «Si comincia con ciao». Al mattino c'è scritto «ciao».", "Mi ha risposto!", "esultare", "felice"], ["Il cartello dice «Ciao». Rispondono in quaranta.", "Ho molti corrispondenti.", "salutare", "imbarazzato"]),
        ],
      },
      {
        titolo: "La seconda lettera", luogo: "ristorante", testo: "Seconda lettera: «Mi piacciono i biscotti storti». {altro} passa di lì fischiettando, ma non sa fischiare.", con: true,
        scelte: [
          s("Fai finta di niente e osserva", "sereno", ["{altro} guarda i biscotti storti e sospira. È lui.", "Ti ho visto sospirare.", "solo", "felice"], ["Fa finta di niente così bene che si dimentica perché.", "Cosa facevo qui?", "solo", "imbarazzato"]),
          s("Prepara biscotti storti", "cucina", ["Escono stortissimi. Uno sembra {altro}.", "Questo ti somiglia.", "cucinare", "orgoglioso"], ["Vuole farli storti. Vengono perfetti.", "Che disastro.", "bruciare", "triste"]),
        ],
      },
      {
        titolo: "L'appuntamento", luogo: "piazza", testo: "Terza lettera: «Stasera, alla fontana». {altro} è già lì. Finge di essere una statua.", con: true,
        scelte: [
          s("Aspetta che parli lui", "sereno", ["La statua, dopo un'ora, dice «ciao». Sa di biscotto.", "Ciao, statua.", "parlare", "felice"], ["Aspettano tutti e due. Un piccione si accomoda.", "Il piccione ha parlato per primo.", "solo", "imbarazzato"]),
          s("Abbraccialo subito", "gentile", ["Lo abbraccia. La statua si scioglie.", "Non eri di marmo.", "abbracciare", "felice"], ["Corre ad abbracciarlo e abbraccia la statua. Quella vera.", "Era fredda, ma gentile.", "cadere", "imbarazzato"]),
        ],
      },
    ],
    finali: [
      f("Amici di penna", "il postino", "Si scrivono ogni giorno, anche se abitano di fronte.", "Caro vicino.", "parlare", 20, 5, 22),
      f("L'abbraccio più lungo", "l'abbraccione", "Restano abbracciati fino a sera. Qualcuno appende un cappello.", "Siamo un attaccapanni.", "abbracciare", 14, 8, 26),
      f("Le lettere del piccione", "l'amico del piccione", "Le lettere erano del piccione. Però ormai sono qui, in tre.", "Grazie, piccione.", "sorpresa", 30, 6, 16),
    ],
  },
];
