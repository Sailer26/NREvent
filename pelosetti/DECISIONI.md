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
