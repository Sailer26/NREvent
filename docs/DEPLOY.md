# Installazione e deploy

Il server è un PC/VPS **Windows** con Docker Desktop: Postgres 16 e l'app girano in container Linux,
con le porte solo su `127.0.0.1`; Caddy (in un container) fa da HTTPS davanti.

## Requisiti (Windows)

- Windows 10/11 (o un server che supporti Docker Desktop: **Windows Server non è supportato da Docker
  Desktop**; lì serve WSL 2 con Docker dentro Linux).
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) con motore WSL 2 e *Linux containers*,
  avvio automatico al login (Settings → General).
- [Git per Windows](https://git-scm.com/download/win).
- Per pubblicare il sito: DNS dei domini verso l'IP pubblico del server, porte 80 e 443 aperte/inoltrate.

## Installazione con lo script

In PowerShell (i comandi della cartella corrente vanno lanciati con `.\` davanti):

```powershell
git clone -b claude/practical-ride-8okvpr <repo> C:\nrevent
cd C:\nrevent
.\install.cmd
```

(Quando il branch sarà unito a quello principale basta `git clone <repo> C:\nrevent`.)

`.\install.cmd` lancia `install.ps1`, che: crea `.env` (password del database casuale, email di notifica,
SMTP facoltativo), crea il Caddyfile per HTTPS (o, se le porte 80/443 sono già occupate da un altro Caddy,
mostra il blocco da aggiungere), costruisce e avvia i container, propone i dati di esempio, crea il primo
utente admin e un'operazione pianificata per il backup notturno in `backups\`. Si può rilanciare: salta
quello che è già fatto. Per aprire il firewall va lanciato da un prompt *come amministratore*.

Poi: `.\install.cmd update` per aggiornare (con backup prima), `.\install.cmd admin` per un altro utente,
`.\install.cmd backup` per un backup al volo.

I comandi `docker compose` qui sotto valgono uguali su Windows e Linux (con il Caddyfile generato aggiungi
`--profile https`).

## Primo avvio (a mano)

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
le email finiscono solo nel log (`docker compose logs app`) e in admin i PDF si scaricano a mano.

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

## Caddy

- **Caddy nostro (consigliato su Windows):** `.\install.cmd` crea `deploy/Caddyfile` e avvia il container
  `caddy` (profilo `https`, porte 80/443). Per cambiare dominio modifica il file e
  `docker compose --profile app --profile https restart caddy`.
- **Caddy già presente** (es. quello di officinaPro): aggiungi al suo Caddyfile
  `nr-event.ch, www.nr-event.ch { reverse_proxy 127.0.0.1:3000 }` (porta = `APP_HOST_PORT`) e ricaricalo.

## Aggiornare

`.\install.cmd update`, oppure a mano: `git pull` e `docker compose --profile app up -d --build`
(più `--profile https` se usi il Caddy in container).

## Controllo dopo il primo avvio

1. `https://nr-event.ch` risponde, `docker compose ps` mostra `app` *healthy*. Riavvia il PC una volta e
   verifica che Docker Desktop e il sito ripartano da soli.
2. Accesso a `/admin` con l'utente creato sopra; cambio password da *Utenti*.
3. Richiesta di prova da `/preventivo`: arriva la notifica a `NOTIFY_EMAIL` e la conferma al cliente.
4. In admin: *Invia* un preventivo a un tuo indirizzo, poi converti, emetti e scarica il PDF della fattura.
   Paga la QR-fattura di prova con l'app della banca solo in lettura (scansione) per verificare i dati.
5. Elimina i dati di prova o, se hai caricato il seed, correggi articoli e kit dal magazzino.

## Backup

`.\install.cmd backup` (o l'operazione pianificata "NR Event backup") salva `backups\nrevent-AAAA-MM-GG-HHMM.sql.gz`
e cancella quelli più vecchi di 30 giorni. Copia la cartella `backups` anche fuori dal server.

Ripristino (database vuoto, app ferma):

```bat
docker compose cp backups\nrevent-....sql.gz postgres:/tmp/r.sql.gz
docker compose exec -T postgres sh -c "gunzip -c /tmp/r.sql.gz | psql -U nrevent -d nrevent"
```
