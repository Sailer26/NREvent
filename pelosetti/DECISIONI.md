# Decisioni

Scelte prese durante lo sviluppo, dalla più generale alla più minuta.

## Progetto
- Il gioco sta in `pelosetti/`, separato dal sito NR Event: ha le sue dipendenze e non tocca la build del sito. Nel sito è cambiata solo l'esclusione della cartella (`tsconfig.json`, `eslint.config.mjs`, `.dockerignore`).
- `riferimento-stile.html` non c'era nella cartella: lo stile segue solo la descrizione.

## Simulazione
- Ogni tiro di dado ha un'etichetta (seme, giorno, scopo). Per questo la grafica, i salti e i caricamenti non possono cambiare il risultato.
- Il giorno si calcola in due blocchi: fino al momento educativo, e dopo la risposta. La città li mette in scena.
- Il momento educativo arriva alla seconda tappa se è successo qualcosa di forte, altrimenti alla terza.
- Gli obiettivi hanno condizioni tutte obbligatorie: così il motivo mostrato è sempre vero.
- Lo stesso consiglio ha effetti diversi secondo il carattere: a un permaloso un rimprovero pesa di più, un testardo si sposta meno.
- Un'opera per abilità ai livelli 3, 6 e 9 (18 in tutto), non una a ogni riuscita: altrimenti le monete perderebbero valore.
- Nelle abilità difficili basta una lezione di un amico più bravo per superare il livello 5.
- Un amico trascurato si raffredda finché torna conoscente, poi si ferma.
- "Sotto 20 e sopra 80 il cambiamento si dimezza" vale in entrambe le direzioni.
- Negozio, opere e visitatori si usano al mattino e alla sera: durante il giorno il pelosetto è in giro.
- Testi: nessuna ripetizione entro 5 giorni finché esistono alternative; un controllo automatico tiene la media sotto una ripetizione a partita.

## Pelosetti
- Un solo disegno in Canvas 2D per città, casa, ritratti e video. La città lo trasforma in texture.
- I colori partono da 28 terne scelte a mano e poi variate di poco: tinte casuali davano accostamenti brutti.
- Da adulto alcuni dettagli (corna, orecchie) sono un po' più grandi, ma forma, colori e motivo non cambiano mai.
- Sotto un cappello il dettaglio sulla testa sparisce: insieme si sovrapponevano male.
- `?galleria` mostra 60 pelosetti, espressioni, crescita, pose e vestiti; `?galleria&da=500` ne mostra altri.

## Giornata e interfaccia
- La città è una funzione del tempo: `creaOrario()` dice dove sono tutti in ogni istante. Per salvare a metà giornata basta il numero di secondi.
- Mentre il pelosetto è in giro i pannelli mostrano la situazione del mattino: altrimenti si scoprirebbe la sera in anticipo. Le monete in alto salgono man mano.
- Sul telefono un pannello aperto copre la città, quindi la giornata aspetta. Su desktop continua.
- "Vai alla sera" prima del momento educativo diventa "Vai al momento": la domanda non si può saltare.
- Le risposte sono in ordine casuale, così non si sceglie a memoria per posizione.
- Caratteri: Grandstander e Nunito (licenza OFL), inclusi nel gioco e mai scaricati da internet durante la partita.
- `?seme=123` rende ripetibile una partita nuova: serve alle prove.

## Città

- La mappa è un'isola di 25×25 caselle: strade ogni 6 caselle, isolati quadrati in mezzo. Le basi degli edifici sono quadrate, così l'ordine davanti/dietro si calcola con la somma delle coordinate.
- Gli edifici sono disegnati una volta in Canvas 2D e usati come texture in PixiJS. Le finestre accese sono uno strato separato che compare di sera.
- Dove si trova ciascuno dipende solo dall'orario del giorno: pausa, x3 e chiusura della pagina non cambiano nulla.
- Se un edificio copre il mio pelosetto diventa trasparente. Durante un evento la telecamera si avvicina un poco, ma solo se lo sta seguendo.
- Ai compagni impegnati in un evento nel posto si aggiungono altri compagni di passaggio: fanno compagnia, non producono effetti.
- Con `prefers-reduced-motion` restano gli spostamenti, che servono a capire, e si fermano oscillazioni, acqua e fumo.
- `?prova` espone l'oggetto `gioco` nella console, per i test automatici.

## Amici, casa e negozio

- Al mattino la variazione di un'amicizia è quella di ieri e lo dice; dopo la partenza diventa quella di oggi.
- Mentre lui è in giro, casa, negozio e guardaroba sono chiusi: gli acquisti di metà giornata cambierebbero eventi già calcolati.
- Un mobile comprato si sistema da solo in un posto sensato; se non c'è posto finisce in «Da sistemare».
- I mobili si spostano toccando oggetto e casella, oppure con quattro frecce e un elenco, per chi usa la tastiera.
- Le opere tenute, regalate o vendute restano nell'elenco come ricordo.

## Video

- La regia sceglie i tre eventi più importanti ma diversi per tipo, posto e azione, e li racconta in ordine. La battuta della scena migliore si sente solo nel finale.
- Nell'archivio restano gli eventi del giorno, non i file: il video si ridisegna uguale ogni volta.
- Scritte sopra i 375 pixel più in basso e spostate a sinistra, dove i social non mettono pulsanti.
- Esportazione, in ordine: WebCodecs (1080×1920, o 720×1280 se il dispositivo non regge); registrazione in tempo reale a 720×1280 con MP4 o WebM, secondo il browser; messaggio chiaro se non c'è niente.
- Quando il browser non sa scrivere AAC si usa `@mediabunny/aac-encoder` (licenza MPL-2.0, circa 1,1 MB), caricato solo al momento dell'esportazione.
- Il menu di condivisione si apre con un secondo tocco: i browser lo permettono solo subito dopo un gesto, e preparare il file richiede più tempo.

## Codice amico, suoni e prestazioni

- Il codice comincia con `PELO1.` e contiene aspetto, nome, carattere, tratti e livelli, più un controllo che scopre errori di copia. Il controllo non è una firma: chi vuole può costruirsi un pelosetto fortissimo, ma ogni valore viene comunque verificato.
- Dal testo incollato si tolgono spazi, a capo e parole intorno al codice.
- Un visitatore non insegna segreti: porta i livelli che aveva, senza la storia della sua partita.
- La musica parte solo dopo il primo tocco, come chiedono i browser, e tace mentre si guarda un video o la scheda è nascosta.
- Se la città scende sotto i 30 fotogrammi al secondo per un paio di secondi, la definizione cala da sola.

## Funzioni future: come preparare il codice

Nessuna di queste esiste nel gioco, nemmeno come pulsante. I punti in cui innestarle:

- **Server e account**: `Archivio` (`src/save/salvataggio.ts`) è l'unico punto che legge e scrive la partita. Un archivio remoto può avere le stesse funzioni; schema e migrazioni restano uguali. In caso di conflitto tra dispositivi va scelta una partita, non mescolata.
- **Multigiocatore**: la simulazione è deterministica (seme + scelte), quindi basta scambiarsi seme e scelte e ricalcolare. Le regole vanno però eseguite anche dal server: `src/sim` non usa grafica né browser e gira già in Node.
- **Pelosetti che si aggiornano**: il codice amico ha un numero di versione. Un codice 2 potrebbe contenere un indirizzo da cui leggere la copia recente; il controllo dei dati resta `leggiCodice`.
- **Chat**: tenerla fuori da `src/sim`. Servono moderazione e regole per i minori prima del codice.
- **Pubblicità e pagamenti**: le monete cambiano solo in `src/sim/partita.ts` e `giornata.ts`. Un acquisto vero dovrebbe passare da una funzione separata, verificata da un server. Le abilità restano fuori dalla vendita.
- **Statuette 3D**: il DNA descrive forma e parti con nomi e misure, non immagini. Un generatore di modelli può partire dallo stesso DNA.
- **Vendita di pelosetti**: serve un proprietario certo, quindi account e server. Il codice amico è una copia e non prova la proprietà.
- **Opzione «adulto»**: `adulto` oggi è solo la quarta fase di crescita. Eventuali testi diversi andrebbero in un secondo insieme dentro `src/data`, scelto all'avvio e con verifica dell'età.

## Contro la monotonia (storie e giorni speciali)

Dopo una prova vera il gioco annoiava dal sesto giorno: finita la cuccia, ogni giornata aveva la stessa forma.

- **Storie a puntate**: dal terzo giorno, tre capitoli in tre giorni e uno di pausa. Al mattino c'è un bivio, la sera si vede com'è finita. Otto storie con tre finali ciascuna; prima di ripetersi si vedono tutte.
- Per riuscire nel bivio contano carattere e abilità, quindi ciò che gli si insegna apre strade diverse. Alcune scelte premiano i «difetti».
- Il terzo finale, quello storto, vale quanto gli altri: gli errori restano divertenti.
- L'ultimo finale dà un soprannome. L'elenco dei finali è nella scheda del pelosetto.
- **Giorni speciali**: uno ogni 2-3 giorni dal quinto. Cambiano la città, una regola vera e uno dei tre obiettivi. Il calendario dipende dal seme.
- La sera anticipa solo cose che succederanno davvero.
- **Case più vicine**: 130, 260 e 480 monete (erano 180, 450 e 1000) e Costruzione 2, 4 e 5. Prima in 30 giorni nessuno arrivava alla terza.
- I salvataggi precedenti continuano: la prima storia comincia il mattino dopo.

## Giornata libera, case e porte

- **Giornata libera**: al mattino, accanto ai tre obiettivi, c'è «Lo guidi tu». Si tocca la città (o l'elenco «Dove andiamo?», utile da tastiera) e lui ci va. Niente premio dell'obiettivo; restano 4 cose da fare, il momento educativo e il video. Passeggiare non consuma nulla. Se oggi c'è una puntata della storia un turno è suo: se non ci si passa, ci va da solo prima di rientrare.
- Gli spostamenti stanno nella giornata salvata: a metà passeggiata si può chiudere e riprendere. La luce avanza con le cose fatte, non con l'orologio.
- **Compagni in casa**: ogni tanto restano a casa, o sono ospiti di un altro. Dal camino esce fumo quando c'è qualcuno.
- **Porta degli altri**: aperta, campanello o chiusa, secondo carattere e rapporto. Si suona una volta al giorno per casa, e la risposta non cambia ricaricando. Di sera si può fare una visita sola, dalla scheda in Amici.
- **La mia porta**: aperta (gli amici entrano da soli), campanello (si decide), chiusa (nessuno, ma più energia).
- **Posti per casa**, padrone compreso: 2, 3, 4, 6, 8. Nella casa di un altro resta sempre un posto per chi suona.
- **Mobili**: su tappeti, stuoie, cuscini e palla si cammina; gli altri fanno da barriera e vanno aggirati. Il negozio lo scrive.

### Altri giocatori dal vivo

Aggiunti su richiesta, dopo la specifica iniziale che escludeva i server. Installazione e dati: `docs/SERVER.md`.

- **Facoltativi**: le funzioni online compaiono solo se la pagina arriva dal suo server (che la segna con un `meta`). Da file o da hosting statico il gioco è quello di prima, senza richieste di rete.
- **Si entra con un codice della città** scelto da chi gestisce il server: è una prova tra conoscenti, non un gioco aperto a tutti.
- **Nessun account**: una chiave casuale per browser. Contro: cambiando telefono non si recupera l'ingresso, e la partita resta nel browser.
- **Nessuna chat**: solo sei gesti già pronti. Restano liberi i nomi dei pelosetti: si può bloccare una persona, e chi gestisce può sospenderla. Prima di aprire a sconosciuti, soprattutto minori, servono moderazione dei nomi, segnalazioni e una verifica legale.
- **Il server decide** porta, posti, caselle e chi è dentro; il gioco manda solo richieste. Il pelosetto e la casa dichiarati vengono controllati nella forma, ma non guadagnati sul server: chi modifica il proprio gioco può mostrarsi più bravo o con una casa più grande. Finché online non si vince niente, va bene così.
- **Campanello**: 25 secondi per rispondere. Dopo un no, o senza risposta, si riprova dopo due minuti. Chi non c'è trova un biglietto, uno al giorno per persona.
- **Linea caduta**: 12 secondi di attesa prima di sparire, così un tunnel non svuota la casa.
- In una visita dal vivo la propria giornata si ferma, come nelle altre visite. Le visite dal vivo non danno premi né cambiano i rapporti con i compagni.
- Un solo processo, stato vivo in memoria, massimo 100 persone insieme. Oltre servirebbe altro.
