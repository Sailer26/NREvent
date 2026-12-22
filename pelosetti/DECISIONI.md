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
