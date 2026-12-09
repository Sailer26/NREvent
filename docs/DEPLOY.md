# Deploy sulla VPS

Stesso schema di officinaPro: Docker Compose (Postgres 16 + app) con le porte solo su `127.0.0.1`
e Caddy davanti per l'HTTPS automatico.

## Primo avvio

```bash
git clone <repo> /opt/nrevent && cd /opt/nrevent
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

## Dati della ditta e QR-fattura

Compila `company` in `src/lib/site.ts` (via, CAP, località, numero IVA, IBAN). Finché IBAN o indirizzo sono
segnaposto le fatture escono senza sezione di pagamento QR (l'admin lo segnala). Con un QR-IBAN si usa il
riferimento QR, con un IBAN normale il riferimento RF; entrambi ricavati dal numero di fattura.

## Caddy

Aggiungi al `Caddyfile` già usato per officinaPro:

```
nr-event.ch, www.nr-event.ch {
	reverse_proxy 127.0.0.1:3000
}
```

poi `sudo systemctl reload caddy`.

## Aggiornare

```bash
git pull && docker compose --profile app up -d --build
```

## Controllo dopo il primo avvio

1. `https://nr-event.ch` risponde, `docker compose ps` mostra `app` *healthy*.
2. Accesso a `/admin` con l'utente creato sopra; cambio password da *Utenti*.
3. Richiesta di prova da `/preventivo`: arriva la notifica a `NOTIFY_EMAIL` e la conferma al cliente.
4. In admin: *Invia* un preventivo a un tuo indirizzo, poi converti, emetti e scarica il PDF della fattura.
   Paga la QR-fattura di prova con l'app della banca solo in lettura (scansione) per verificare i dati.
5. Elimina i dati di prova o, se hai caricato il seed, correggi articoli e kit dal magazzino.

## Backup

Come per officinaPro, `pg_dump` notturno:

```bash
docker compose exec -T postgres pg_dump -U nrevent nrevent | gzip > /backup/nrevent-$(date +%F).sql.gz
```
