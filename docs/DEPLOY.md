# Installazione e deploy

Il server è **Windows**, lo stesso schema di officinaPro: PostgreSQL installato come servizio di Windows,
Node 24, app avviata come servizio con **NSSM**, solo su `127.0.0.1`; davanti il reverse proxy già usato per
officinaPro fa l'HTTPS. Niente Docker.

## Requisiti (già presenti se sul server gira officinaPro)

- PostgreSQL (servizio di Windows) e la password dell'utente `postgres`.
- Node 24 LTS, Git per Windows.
- NSSM (`nssm` nel PATH oppure `C:\OfficinaPro\tools\nssm.exe`, trovato da solo).

## Installazione

In PowerShell **come amministratore**:

```powershell
git clone -b claude/practical-ride-8okvpr <repo> C:\nrevent
cd C:\nrevent
.\install.cmd
```

(Quando il branch sarà unito a quello principale basta `git clone <repo> C:\nrevent`.)

`install.ps1`:
1. controlla Node, git, PostgreSQL e NSSM;
2. crea sul PostgreSQL esistente l'utente e il database `nrevent` (password casuale) e il file `.env`
   (porta 3000 o la prima libera, email di notifica, SMTP facoltativo), leggibile solo da amministratori e SYSTEM;
3. `npm ci`, build, migrazioni; propone i dati di esempio;
4. crea il servizio `NREvent` con NSSM (avvio automatico, log in `C:\nrevent-data\logs`) e controlla che risponda;
5. crea il primo utente admin;
6. pianifica il backup notturno (`pg_dump` alle 3:15 come SYSTEM, ultimi 30 in `C:\nrevent-data\backup`);
7. mostra il blocco da aggiungere al reverse proxy.

Non tocca officinaPro (database, utente, servizio e porta propri). Si può rilanciare: salta quello che è già fatto.

Poi, sempre da amministratore:
- `.\install.cmd update`: backup, ultime modifiche del branch, `npm ci`, build, migrazioni, riavvio e controllo.
  Se build o migrazioni falliscono torna alla versione di prima e riavvia quella.
- `.\install.cmd admin`: un altro utente del pannello (gli altri anche da *Admin → Utenti*).
- `.\install.cmd backup`: backup adesso.

Opzioni: `-DataDir`, `-Port`, `-PgPort`, `-PgBin`, `-Nssm`, `-Service` (es. `.\install.cmd -Port 3100`).

## Con Docker (alternativa, server Linux)


```bash
git clone <repo> nrevent && cd nrevent
cp .env.example .env   # imposta POSTGRES_PASSWORD lunga e casuale
docker compose --profile app up -d --build
```

All'avvio il servizio `migrate` applica le migrazioni del database, poi parte `app` su `127.0.0.1:3000`.

Solo la prima volta, per caricare gli articoli e i kit di esempio dei prototipi (da correggere poi in admin):

```bash
docker compose --profile app run --rm migrate npx prisma db seed
```

Crea il primo utente del pannello `/admin` (la password viene chiesta a terminale, almeno 10 caratteri).
Gli altri utenti si aggiungono poi da *Admin → Utenti*.

```bash
docker compose --profile app run --rm migrate npm run create-admin -- nome@nr-event.ch "Nome Cognome"
```

## Email

Imposta in `.env` le variabili `SMTP_*` (vedi `.env.example`) con la casella da cui partono le email,
di solito `info@nr-event.ch` presso il provider del dominio. Senza `SMTP_HOST` il sito funziona lo stesso:
le email finiscono solo nel log (`C:\nrevent-data\logs\nrevent.log`; con Docker `docker compose logs app`) e in admin i PDF si scaricano a mano.

Perché le email non finiscano nello spam, il dominio deve avere SPF e DKIM del provider (e un record DMARC).
`SMTP_FROM` deve usare lo stesso dominio della casella SMTP.

Email inviate: notifica a `NOTIFY_EMAIL` per contatti e richieste (con risposta diretta al cliente), conferma
di ricezione al cliente, preventivo in PDF (*Invia*), fattura in PDF con QR (*Emetti*), *Sollecito*.

## Dati della ditta, QR-fattura e IVA

Si impostano in *Admin → Impostazioni*: nome commerciale, intestatario del conto (beneficiario della
QR-fattura: deve coincidere con il titolare dell'IBAN, anche se è un conto privato), indirizzo, IBAN, IVA.
Finché IBAN o indirizzo mancano le fatture escono senza sezione di pagamento QR. Con un QR-IBAN si usa il
riferimento QR, con un IBAN normale il riferimento RF; entrambi ricavati dal numero di fattura.

L'IVA è disattivata di default: va attivata (con l'aliquota) solo con l'iscrizione al registro IVA.

## Reverse proxy

Nel reverse proxy che già pubblica officinaPro aggiungi il dominio verso la porta dell'app (`PORT` nel `.env`).
Con Caddy:

```
nr-event.ch, www.nr-event.ch {
	reverse_proxy 127.0.0.1:3000
}
```

e i record DNS di `nr-event.ch` e `www` verso l'IP pubblico del server.

## Aggiornare

Windows: `.\install.cmd update`. Docker: `git pull` e `docker compose --profile app up -d --build`.

## Controllo dopo il primo avvio

1. `https://nr-event.ch` risponde. Riavvia il server una volta e verifica che il servizio `NREvent` riparta da solo.
2. Accesso a `/admin` con l'utente creato sopra; cambio password da *Utenti*.
3. Richiesta di prova da `/preventivo`: arriva la notifica a `NOTIFY_EMAIL` e la conferma al cliente.
4. In admin: *Invia* un preventivo a un tuo indirizzo, poi converti, emetti e scarica il PDF della fattura.
   Paga la QR-fattura di prova con l'app della banca solo in lettura (scansione) per verificare i dati.
5. Elimina i dati di prova o, se hai caricato il seed, correggi articoli e kit dal magazzino.

## Backup

Windows: ogni notte in `C:\nrevent-data\backup` (operazione pianificata "NR Event backup"), più uno prima di ogni
aggiornamento (`prima-aggiornamento-*.sql`). Le foto degli articoli (`C:\nrevent-data\uploads`, riga `UPLOAD_DIR`
del `.env`) vengono copiate a ogni backup in `C:\nrevent-data\backup\uploads`. Copia la cartella anche fuori dal server.

Ripristino (servizio fermo, database vuoto), con `psql` della cartella di PostgreSQL:

```powershell
nssm stop NREvent
psql -d "<DATABASE_URL del .env, senza ?schema=public>" -f C:\nrevent-data\backup\nrevent-AAAA-MM-GG-HHMM.sql
nssm start NREvent
```

Le foto si rimettono copiando `C:\nrevent-data\backup\uploads` in `C:\nrevent-data\uploads`.
