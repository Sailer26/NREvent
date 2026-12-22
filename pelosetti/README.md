# Pelosetti

Un gioco nel browser: scegli un uovo, educa il pelosetto che ne esce e guarda come se la cava in città. Funziona tutto sul dispositivo: nessun server, nessun account, nessun dato inviato. Chi vuole può aggiungere la **città online**, dove si incontrano gli altri giocatori dal vivo: vedi [docs/SERVER.md](docs/SERVER.md).

Al mattino si sceglie un obiettivo oppure una **giornata libera**: si tocca la città e lui ci va, incontra chi vuole e suona alle porte degli altri.

## Avviarlo

Serve Node 22 o più recente.

```bash
npm install
```

```bash
npm run dev
```

`npm run build` crea due versioni:

- `dist/`: da pubblicare su un hosting statico;
- `pelosetti.html`: un file solo, che si apre con un doppio clic anche senza internet.

## Pubblicarlo

Carica il contenuto di `dist/` su un qualsiasi hosting statico (Netlify, Cloudflare Pages, GitHub Pages o una cartella del tuo server). Funziona anche in una sottocartella. Serve **HTTPS**: senza, il telefono non offre la condivisione dei video e può rifiutare l'esportazione veloce.

## Provarlo sul telefono

Il modo più affidabile è aprire l'indirizzo HTTPS pubblicato. Per una prova veloce con telefono e computer sullo stesso Wi-Fi:

```bash
npm run dev -- --host
```

Poi apri sul telefono l'indirizzo «Network» che compare. In questo modo si gioca, ma condivisione ed esportazione veloce possono mancare perché l'indirizzo non è HTTPS.

## Controlli

- `npm test`: regole, carattere, disegno, città, video, codice amico.
- `npm run e2e`: partita completa nel browser, su telefono e desktop (prima `npm run build`).
- `npm run simula -- --giorni 30 --partite 200`: statistiche di equilibrio.
- Nell'indirizzo: `?galleria` mostra 60 pelosetti, `?azioni` tutte le azioni, `?fotogrammi=1` alcuni video, `?seme=7` una partita ripetibile.

## Dove sta cosa

`src/sim` le regole, senza grafica · `src/data` tutti i testi e i prezzi · `src/pet` il disegno dei pelosetti · `src/city` la città · `src/video` regia, musica ed esportazione · `src/ui` l'interfaccia · `src/save` salvataggi e codice amico.

Le scelte fatte sono in [DECISIONI.md](DECISIONI.md).
