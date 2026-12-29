@AGENTS.md

# NR Event Solutions — sito + pannello admin

Impresa generale per eventi (Svizzera): audio/luci/video, noleggio/vendita/montaggio, riparazioni elettronica, capannoni/tensostrutture/arredi, formazione, comunicazione. Solo italiano.

Il prototipo di riferimento (layout, testi, comportamento) è in `docs/design/*.dc.html`: leggi il file della pagina prima di riscriverla. Il brief originale è in `nr-handoff.zip`.

## Decisioni prese (2026-12-09)
- Stack: Next.js 16 (App Router, Cache Components) + TypeScript + Tailwind 4 + Prisma 7 su **Postgres**.
- Hosting: server **Windows** come officinaPro: PostgreSQL come servizio, Node 24, app come servizio NSSM (`node .next/standalone/server.js`, solo 127.0.0.1), reverse proxy già esistente. Docker resta per lo sviluppo e come alternativa Linux. Vedi `docs/DEPLOY.md`.
- Email di notifica dei form: **info@nr-event.ch** (`NOTIFY_EMAIL`).
- **Disponibilità del magazzino per date** fin dalla prima versione del catalogo/preventivo.
- **Arrotondamenti sempre per eccesso** (importi CHF e giorni di noleggio).
- Admin **multi-utente**.
- Logo: `public/logo.png` (fondo chiaro) e `public/logo-on-dark.png` (fondo scuro), ricavati da `NR_Event_Solutions_logo_white.png`.

## Design tokens
nero #0E0E0E · oro #C9A94A · oro scuro (testo) #86691B · sfondo #F7F5EF · linee #E4DFD0 · muted #5C5A52 (in `src/app/globals.css` come `ink`, `gold`, `gold-dark`, `paper`, `line`, `muted`).
Stati: verde #E3EDDF/#2F5D2A · giallo #F6EBC7/#6B5210 · rosso #F5DCD8/#8A2A1E · grigio #ECE9DF/#5C5A52 · blu (Richiesta) #DCE6F2/#1F4A7A
Font: Archivo (titoli, 600–800), Inter (testo), self-hosted con Fontsource. Bottoni min 44px, mobile-first.

## Rotte
Pubbliche: `/`, `/chi-siamo`, `/servizi`, `/progetti`, `/catalogo`, `/catalogo/[id]`, `/preventivo`, `/contatti`, `/privacy`, `/note-legali`.
Admin (`/admin`, protetta): `dashboard`, `preventivi`, `fatture`, `clienti`, `magazzino` (+ `magazzino/categorie`), `kit`, `utenti`, `impostazioni`; PDF `/admin/pdf/{preventivo,fattura}/[id]`.

## Piano a passi
1. Layout pubblico + modulo contatti su DB — **fatto**.
2. Catalogo + carrello + preventivo con DB e disponibilità per date — **fatto**.
3. Admin (login multi-utente, preventivi, fatture, magazzino, kit, dashboard, utenti) — **fatto**.
4. Email (SMTP), PDF con QR-fattura — **fatto**; messa in produzione sulla VPS: da fare (vedi `docs/DEPLOY.md`).

## Comportamento da implementare
- Carrello preventivo: articoli {id, nome, categoria, qty}, persistito (localStorage/cookie) e letto da /preventivo.
- /preventivo: validazione (nome, email, data inizio, consenso privacy, ≥1 articolo o note), servizi richiesti, giorni calcolati dalle date. Submit → crea `Richiesta` (ref `RQ-AAAA-NNN`), email a NR, svuota carrello.
- Admin preventivi: tab per stato (Richiesta, Bozza, Inviato, Accettato, Rifiutato), ricerca, voci modificabili, listino per articolo, imponibile + IVA (da Impostazioni) = totale (CHF), azioni Invia/Duplica/Accetta/Rifiuta/Converti in fattura, nuovo `P-AAAA-NNN`.
- Admin dashboard, fatture, magazzino, kit: vedi i file in `docs/design/`.

## Disponibilità (src/lib/availability.ts)
- Pezzi liberi in un intervallo = totale − in riparazione − **picco giornaliero** dei pezzi nei preventivi **ACCETTATI** che toccano quelle date.
- Richieste, bozze e preventivi inviati non impegnano il magazzino. `fuoriSede` è lo stato fisico attuale, non entra nel calcolo per date.
- Il sito mostra solo "disponibile / limitata (N) / non disponibile"; la richiesta parte comunque.

## Convenzioni
- Importi in centesimi di CHF (Int). Giorni di noleggio: primo e ultimo compresi (`rentalDays`).
- Letture DB nelle pagine: `connection()` + `<Suspense>` (vedi `src/lib/catalog.ts`), così la build non tocca il database.
- Hook che leggono l'URL (`usePathname`, `useSearchParams`) solo dentro `<Suspense>`.
- Carrello: `src/lib/cart.ts` (localStorage `nr_cart`: articoli + date scelte).
- Form pubblici: validazione zod lato server, anti-spam in `src/lib/spam.ts` (honeypot, tempo minimo, limite per IP) applicato dopo la validazione.
- Invia i form con `onSubmit` + `startTransition(() => action(fd))`, non con `action={...}`: React altrimenti svuota il modulo anche in caso di errori.
- Admin: login proprio (`src/lib/auth`: scrypt, tabella `Sessione`, cookie `nr_admin`). `src/proxy.ts` fa solo il redirect ottimistico: **ogni pagina e ogni Server Action chiama `requireUser()`**.
- Server Action admin: restituiscono `ActionResult` (`src/lib/admin/result.ts`), chiamate dal client con `useRun()` (`src/components/admin/ui.tsx`), poi `refresh()`.
- Movimenti di magazzino (uscita/rientro/carico/scarico/riparazione) scrivono sempre un `Movimento` con il nome dell'utente.
- Fatture: snapshot delle righe del preventivo (JSON); emissione solo con indirizzo; scadenza a 30 giorni.
- Dati della ditta e IVA: tabella `Impostazioni` (una riga), `getSettings()` in `src/lib/settings.ts`, pagina Admin → Impostazioni. Oggi la ditta è solo un nome: i pagamenti vanno sul conto privato del titolare, che è il beneficiario della QR-fattura (`titolare`). IVA disattivata di default.
- IVA: aliquota in centesimi di punto (`ivaBp`, 810 = 8.1%), `totals(righe, ivaBp)`. Bozze (preventivi RICHIESTA/BOZZA, fatture BOZZA) seguono l'impostazione attuale; uscendo dalla bozza l'aliquota viene salvata sul documento.
- PDF (pdfkit + swissqrbill, `src/lib/pdf`): QR solo con IBAN e indirizzo compilati (`src/lib/qrbill.ts`). Elenco magazzino: `/admin/pdf/magazzino` e `/admin/export/magazzino` (CSV), `?categoria=AUDIO`.
- Voci: al giorno (qtà × giorni × prezzo) o `forfait` (qtà × prezzo), `scontoBp` per voce; sconto sul documento `scontoBp` o `scontoFisso` (`totals(righe, ivaBp, sconto)`, sconti arrotondati per difetto).
- Clienti: tabella `Cliente` (Admin → Clienti). Preventivi e fatture hanno `clienteId` (facoltativo) e una **copia** dei dati: scegliere il cliente (`ClientPicker` in `src/components/admin/clients.tsx`, con "+ Nuovo cliente" in una finestra) li copia; la fattura riceve anche l'indirizzo (`clientAddress` in `src/lib/clients.ts`).
- Voci riordinabili col drag & drop (`SortableList` in `src/components/admin/sortable.tsx`, dnd-kit, anche da tastiera); nel PDF la colonna Unità dice "al giorno" o "pz." (prezzo fisso).
- Aggiunta di articoli (preventivi, kit): prima la categoria, poi l'articolo (`CategoryArticleSelect`).
- Categorie del magazzino: tabella `Categoria` (nome, `slug` per `/catalogo?categoria=`, `prefisso` dei codici, descrizione in home, `pubblica`, `ordine`), gestite in `/admin/magazzino/categorie`; letture con `getCategories()` / `getPublicCategories()` (`src/lib/categories.ts`). Sul sito solo articoli pubblici in categorie pubbliche.
- Foto articoli: `Articolo.immagini` (la prima è la principale), file webp in `UPLOAD_DIR` (`src/lib/media.ts`), servite da `/media/[file]`; caricamento da `/admin/api/immagini/[id]` (route handler: le Server Action hanno un limite di 1 MB).
- Email: `src/lib/mail.ts` (nodemailer, variabili `SMTP_*`; senza `SMTP_HOST` solo log). Nei form pubblici le email partono con `after()`; in admin Invia/Emetti/Sollecito allegano il PDF.
- Testi con [parentesi] sono segnaposto da compilare (dati in `src/lib/site.ts`).

## Comandi
Server Windows (da amministratore): `.\install.cmd` → `install.ps1` (install, update, admin, backup; vedi `docs/DEPLOY.md`). `npm run build` copia `public` e `.next/static` nella build standalone (`scripts/standalone-assets.mjs`).
`npm run dev` · `npm run build` · `npm run lint` · `npm run check` · `npm run db:migrate` (sviluppo) · `npm test` · `npx prisma db seed` (articoli e kit di esempio) · `npm run create-admin -- email "Nome"` · `docker compose up -d postgres` (DB locale su 5434).
