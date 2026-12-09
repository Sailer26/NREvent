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

## Backup

Come per officinaPro, `pg_dump` notturno:

```bash
docker compose exec -T postgres pg_dump -U nrevent nrevent | gzip > /backup/nrevent-$(date +%F).sql.gz
```
