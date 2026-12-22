# Città online: il server

Un solo programma Node serve il gioco e la città dal vivo; i dati stanno in PostgreSQL. Sulla VPS è un servizio Windows come OfficinaPro, CantiereCasa e Red Buck: niente Docker, stesso Caddy, stesso PostgreSQL (con database e utente suoi).

| | |
|---|---|
| Porta | 5400, solo su 127.0.0.1 |
| Servizio | `Pelosetti` |
| Programma | `C:\Pelosetti\repo\pelosetti` |
| Impostazioni | `C:\Pelosetti\.env` (solo amministratori) |
| Registro | `C:\Pelosetti\logs\app.log` |
| Backup | ogni notte alle 3:25 in `C:\Pelosetti-backup`, 30 giorni |

## Installare sulla VPS

Serve: un sottodominio con un record DNS **A** verso la VPS e la password dell'utente `postgres`.

In PowerShell **come amministratore**:

```powershell
Invoke-WebRequest https://raw.githubusercontent.com/Sailer26/NREvent/claude/confident-knuth-6zy5on/pelosetti/deploy/windows/installa.ps1 -OutFile C:\installa-pelosetti.ps1
```

```powershell
powershell -ExecutionPolicy Bypass -File C:\installa-pelosetti.ps1
```

Chiede il dominio e la password di `postgres` (usata una volta, non salvata). Alla fine mostra il **codice della città**: chi ce l'ha può entrare.

- Prima di toccare qualcosa controlla programmi, porta e database.
- Aggiunge un blocco al Caddyfile comune dopo averne fatto una copia; se il risultato non è valido rimette quello di prima. Caddy si riavvia: gli altri siti si fermano per pochi secondi, poi lo script controlla che rispondano.
- **Aggiornare**: rilancia lo stesso comando. Fa un backup prima di riavviare.

## Provarlo

1. Apri il gioco su due dispositivi, o in una finestra normale e una anonima.
2. In entrambi: Amici, «Città online», codice della città.
3. Uno sceglie «Lo guidi tu» e cammina: l'altro lo vede in strada con il nome sopra.
4. Suona alla porta dell'altro: dall'altra parte compare la richiesta.

## Gestirlo

In PowerShell come amministratore, dalla cartella `C:\Pelosetti\repo\pelosetti`:

```powershell
node --env-file=C:\Pelosetti\.env dist-server\index.js elenco
```

`sospendi ID`, `riammetti ID` ed `elimina ID` al posto di `elenco` agiscono su un giocatore. Per cambiare il codice della città: `CODICE_CITTA` nel file `.env`, poi `Restart-Service Pelosetti`. Chi è già entrato resta.

Ripristinare un backup (sostituisce i dati attuali), a servizio fermo: `pg_restore --clean --if-exists --no-owner --dbname=<DATABASE_URL> file.dump`.

## Cosa conserva

Per giocatore: nome, aspetto, carattere e abilità del pelosetto, casa e mobili, impostazione della porta, ultimo accesso, visite, blocchi. L'identità è una chiave casuale nel browser; nel database c'è solo la sua impronta. Nessuna email, password o indirizzo IP. Le visite si cancellano dopo 60 giorni, chi non torna dopo 180. «Esci dalla città online» cancella subito; nei backup resta fino a 30 giorni.

**La partita non è sul server**: resta nel browser. Chi cancella i dati del browser perde partita e ingresso.

## In locale

Con un PostgreSQL 13 o più recente: copia `.env.example` in `.env`, poi `npm run build`, `npm run build:server`, `npm run avvia`.

Prove del server (**svuotano** il database indicato): `DATABASE_URL_PROVA=postgres://… npm test`. Due browser veri: `ONLINE_URL=http://127.0.0.1:5400 CODICE=PROVA-1 npx playwright test online`.
