/**
 * Il server di Pelosetti: serve il gioco già costruito (dist/) e la città dal vivo.
 *   node --env-file=.env dist-server/index.js             avvia
 *   node --env-file=.env dist-server/index.js migra       solo migrazioni del database
 *   node --env-file=.env dist-server/index.js elenco      chi gioca
 *   node --env-file=.env dist-server/index.js sospendi ID | riammetti ID | elimina ID
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, resolve, sep } from "node:path";
import { WebSocketServer, type WebSocket } from "ws";
import { CHIUSO, leggiMessaggio, leggiProfilo, type DaServer } from "../src/rete/protocollo";
import { Citta, nomeDi, type Filo } from "./citta";
import { Db } from "./db";

const obbligatoria = (n: string) => {
  const v = process.env[n]?.trim();
  if (!v) throw new Error(`Manca ${n} nel file .env`);
  return v;
};
const db = new Db(obbligatoria("DATABASE_URL"));
const [comando = "avvia", soggetto = ""] = process.argv.slice(2);

if (comando !== "avvia") {
  await db.migra();
  if (comando === "elenco") console.table((await db.pool.query("SELECT id, nome, sospeso, creato, visto FROM giocatori ORDER BY visto DESC LIMIT 200")).rows);
  else if (["sospendi", "riammetti", "elimina"].includes(comando)) {
    if (!/^[0-9a-f-]{36}$/.test(soggetto)) throw new Error("Serve l'ID del giocatore: si vede con «elenco»");
    const fatto = comando === "elimina" ? await db.elimina(soggetto) : !!(await db.pool.query("UPDATE giocatori SET sospeso = $2 WHERE id = $1", [soggetto, comando === "sospendi"])).rowCount;
    console.log(fatto ? "Fatto. Se è collegato, esce entro un minuto." : "Nessun giocatore con questo ID.");
  } else if (comando === "migra") console.log("Database aggiornato.");
  else throw new Error(`Comando sconosciuto: ${comando}`);
  await db.pool.end();
} else await avvia();

async function avvia() {
  const PORTA = Number(process.env.PORT || 5400), HOST = process.env.HOST || "127.0.0.1";
  const codiceCitta = obbligatoria("CODICE_CITTA");
  const origine = process.env.ORIGINE?.trim().replace(/\/$/, "") || null;
  const proxy = Number(process.env.PROXY_FIDATI || 0);
  const DIST = resolve(process.env.CARTELLA_GIOCO || "dist");
  // Il gioco riconosce così che c'è un server: aperto da file o altrove resta com'era.
  const pagina = readFileSync(resolve(DIST, "index.html"), "utf8").replace("</head>", '<meta name="pelosetti-server" content="1"></head>');

  for (const m of await db.migra()) console.log("Migrazione applicata:", m);
  const citta = new Citta(db);

  const ip = (q: IncomingMessage) => {
    const x = String(q.headers["x-forwarded-for"] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    return (proxy > 0 && x[x.length - proxy]) || q.socket.remoteAddress || "?";
  };
  /** Contatori in memoria: tentativi per indirizzo, dimenticati ogni ora. */
  const tentativi = new Map<string, number>();
  const troppi = (k: string, max: number) => {
    const n = (tentativi.get(k) ?? 0) + 1;
    tentativi.set(k, n);
    return n > max;
  };
  const uguali = (a: string, b: string) => {
    const f = (s: string) => createHash("sha256").update(s.trim().toUpperCase()).digest();
    return timingSafeEqual(f(a), f(b));
  };
  const permessa = (q: IncomingMessage) => {
    const o = q.headers.origin;
    if (origine) return o === origine;
    try {
      return !!o && new URL(o).host === q.headers.host;
    } catch {
      return false;
    }
  };

  const TIPI: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".wasm": "application/wasm" };
  const rispondi = (r: ServerResponse, stato: number, corpo: string | Buffer, tipo = "application/json", cache = "no-store") => {
    r.writeHead(stato, {
      "content-type": tipo, "cache-control": cache, "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-frame-options": "DENY",
      "content-security-policy": "default-src 'none'; script-src 'self' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    });
    r.end(corpo);
  };
  const json = (r: ServerResponse, stato: number, x: unknown) => rispondi(r, stato, JSON.stringify(x));
  const corpo = async (q: IncomingMessage): Promise<unknown> => {
    let n = 0;
    const pezzi: Buffer[] = [];
    for await (const p of q as AsyncIterable<Buffer>) {
      if ((n += p.length) > 16384) return null;
      pezzi.push(p);
    }
    try {
      return JSON.parse(Buffer.concat(pezzi).toString("utf8"));
    } catch {
      return null;
    }
  };

  async function gestisci(q: IncomingMessage, r: ServerResponse) {
    const via = decodeURIComponent(new URL(q.url ?? "/", "http://x").pathname);
    if (via === "/api/health") {
      const ok = await db.vivo();
      return json(r, ok ? 200 : 503, { status: ok ? "ok" : "database", online: citta.online });
    }
    if (via === "/api/entra" && q.method === "POST") {
      if (!permessa(q)) return json(r, 403, { errore: "origine" });
      if (troppi(`e${ip(q)}`, 20)) return json(r, 429, { errore: "troppi" });
      const x = (await corpo(q)) as { invito?: unknown; profilo?: unknown } | null;
      if (typeof x?.invito !== "string" || !uguali(x.invito, codiceCitta)) return json(r, 403, { errore: "invito" });
      const p = leggiProfilo(x.profilo);
      if (!p) return json(r, 400, { errore: "profilo" });
      const chiave = randomBytes(32).toString("hex");
      await db.crea(chiave, nomeDi(p), p);
      return json(r, 201, { chiave });
    }
    if (via === "/api/io" && q.method === "DELETE") {
      if (!permessa(q)) return json(r, 403, { errore: "origine" });
      const g = await db.cerca(String(q.headers.authorization ?? "").replace(/^Bearer /, ""));
      if (!g) return json(r, 404, { errore: "chiave" });
      // Chi è sospeso resta registrato, altrimenti basterebbe cancellarsi e rientrare.
      if (g.sospeso) return json(r, 403, { errore: "sospeso" });
      await db.elimina(g.id);
      citta.parte(g.id, CHIUSO.chiave);
      return json(r, 200, { ok: true });
    }
    if (via.startsWith("/api/")) return json(r, 404, { errore: "via" });
    if (q.method !== "GET" && q.method !== "HEAD") return json(r, 405, { errore: "metodo" });
    if (via === "/" || via === "/index.html") return rispondi(r, 200, pagina, TIPI[".html"], "no-cache");
    const file = resolve(DIST, `.${via}`), tipo = TIPI[extname(file)];
    if (!file.startsWith(DIST + sep) || !tipo || !(await stat(file).then((s) => s.isFile(), () => false))) return rispondi(r, 404, "Non trovato", "text/plain; charset=utf-8");
    // I file in assets/ cambiano nome a ogni versione.
    rispondi(r, 200, await readFile(file), tipo, via.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache");
  }
  const http = createServer((q, r) => {
    gestisci(q, r).catch((e: unknown) => {
      if (e instanceof URIError) return json(r, 400, { errore: "via" });
      console.error(q.method, q.url, e);
      if (!r.headersSent) json(r, 500, { errore: "server" });
      else r.end();
    });
  });

  // ───── Dal vivo
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16384 });
  const perIp = new Map<string, number>();
  http.on("upgrade", (q, presa, testa) => {
    const chi = ip(q);
    if (q.url !== "/api/vivo" || !permessa(q) || (perIp.get(chi) ?? 0) >= 20) {
      presa.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      return;
    }
    wss.handleUpgrade(q, presa, testa, (ws) => collega(ws, chi));
  });
  const vivi = new WeakSet<WebSocket>();
  function collega(ws: WebSocket, chi: string) {
    perIp.set(chi, (perIp.get(chi) ?? 0) + 1);
    vivi.add(ws);
    const filo: Filo = {
      invia: (m: DaServer) => {
        if (ws.readyState !== ws.OPEN) return;
        // Chi non riesce a stare al passo si ricollega, invece di riempire la memoria.
        if (ws.bufferedAmount > 1e6) ws.terminate();
        else ws.send(JSON.stringify(m));
      },
      chiudi: (codice) => ws.close(codice),
    };
    let id: string | null = null, saluto = false, gettoni = 40, ora = Date.now();
    const muto = setTimeout(() => id ?? ws.terminate(), 10_000);
    // I messaggi di una persona si trattano uno alla volta, nell'ordine in cui arrivano.
    let coda = Promise.resolve();
    ws.on("message", (dati, binario) => {
      const adesso = Date.now();
      gettoni = Math.min(40, gettoni + ((adesso - ora) / 1000) * 15) - 1;
      ora = adesso;
      const m = binario || gettoni < 0 ? null : leggiMessaggio(String(dati));
      if (gettoni < -200) return ws.terminate();
      if (!m) return;
      coda = coda.then(async () => {
        if (m.t !== "ciao") return id ? citta.riceve(id, m) : undefined;
        if (saluto) return;
        saluto = true;
        const g = await db.cerca(m.chiave);
        if (!g || g.sospeso) return ws.close(CHIUSO.chiave);
        if (ws.readyState !== ws.OPEN) return;
        const { codice, giorno, indossa, casa, x, y, dentro } = m;
        if (await citta.entra(g.id, filo, { codice, giorno, indossa, casa }, { x, y, dentro })) {
          id = g.id;
          if (ws.readyState !== ws.OPEN) citta.cade(id, filo);
        }
      }).catch((e: unknown) => {
        console.error("Dal vivo:", e);
        ws.close(1011);
      });
    });
    ws.on("pong", () => vivi.add(ws));
    ws.on("error", () => ws.terminate());
    ws.on("close", () => {
      clearTimeout(muto);
      const n = perIp.get(chi)! - 1;
      if (n) perIp.set(chi, n);
      else perIp.delete(chi);
      if (id) citta.cade(id, filo);
    });
  }

  setInterval(() => citta.battito(), 300);
  setInterval(() => {
    for (const ws of wss.clients) {
      if (!vivi.delete(ws)) ws.terminate();
      else ws.ping();
    }
  }, 25_000);
  setInterval(() => void (async () => {
    // Chi è stato sospeso o eliminato dalla riga di comando esce anche da qui.
    const ids = citta.collegati();
    if (!ids.length) return;
    const ok = new Set((await db.pool.query<{ id: string }>("SELECT id FROM giocatori WHERE id = ANY($1::uuid[]) AND NOT sospeso", [ids])).rows.map((x) => x.id));
    for (const id of ids) if (!ok.has(id)) citta.parte(id, CHIUSO.chiave);
  })().catch((e: Error) => console.error("Controllo presenze:", e.message)), 45_000);
  setInterval(() => tentativi.clear(), 3_600_000);
  const pulisci = () => void db.pulisci().then((n) => n && console.log(`Cancellati ${n} giocatori inattivi`), (e: Error) => console.error("Pulizia:", e.message));
  pulisci();
  setInterval(pulisci, 86_400_000);

  const spegni = () => {
    for (const ws of wss.clients) ws.close(1012);
    http.close();
    setTimeout(() => process.exit(0), 500);
  };
  process.on("SIGTERM", spegni);
  process.on("SIGINT", spegni);
  http.listen(PORTA, HOST, () => console.log(`Pelosetti su http://${HOST}:${PORTA}`));
}
