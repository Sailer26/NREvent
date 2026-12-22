import { spawn, type ChildProcess } from "node:child_process";
import pg from "pg";
import { afterAll, beforeAll, expect, it as prova } from "vitest";
import { WebSocket } from "ws";
import type { DaServer, Profilo } from "../src/rete/protocollo";
import { leggiCasa, leggiMessaggio } from "../src/rete/protocollo";
import { creaCodice } from "../src/save/codice";
import { nuovaPartita } from "../src/sim/partita";

/** Serve un Postgres di prova, che viene svuotato: DATABASE_URL_PROVA=postgres://… (e prima «npm run build:server»). */
const url = process.env.DATABASE_URL_PROVA;
const it = prova.skipIf(!url);
const PORTA = 5498, BASE = `http://127.0.0.1:${PORTA}`;
let server: ChildProcess, sql: pg.Client;

beforeAll(async () => {
  if (!url) return;
  sql = new pg.Client(url);
  await sql.connect();
  await sql.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
  await sql.query("SELECT 1");
  server = spawn("node", ["dist-server/index.js"], { env: { ...process.env, DATABASE_URL: url, PORT: String(PORTA), CODICE_CITTA: "PROVA-1", PROXY_FIDATI: "1", CARTELLA_GIOCO: "dist" }, stdio: "inherit" });
  for (let i = 0; i < 50; i++) if (await fetch(`${BASE}/api/health`).then((r) => r.ok, () => false)) return;
    else await new Promise((r) => setTimeout(r, 100));
  throw new Error("Il server non parte");
}, 15_000);
afterAll(async () => {
  server?.kill();
  await sql?.end();
});

const profilo = (seme: number, casa: Partial<Profilo["casa"]> = {}): Profilo => ({ codice: creaCodice(nuovaPartita(seme, 0).io), giorno: 3, indossa: [], casa: { livello: 1, arredi: [], porta: "campanello", ...casa } });
const entra = (p: unknown, invito = "prova-1", testate: Record<string, string> = {}) => fetch(`${BASE}/api/entra`, { method: "POST", headers: { origin: BASE, "x-forwarded-for": `10.0.0.${Math.floor(Math.random() * 250)}`, ...testate }, body: JSON.stringify({ invito, profilo: p }) });

class Finto {
  ricevuti: DaServer[] = [];
  id = "";
  chiuso = 0;
  private constructor(readonly ws: WebSocket, readonly chiave: string) {
    ws.on("message", (d) => this.ricevuti.push(JSON.parse(String(d)) as DaServer));
    ws.on("close", (c) => (this.chiuso = c));
  }
  static async apri(p: Profilo, chiave?: string) {
    const k = chiave ?? ((await (await entra(p)).json()) as { chiave: string }).chiave;
    const ws = new WebSocket(`ws://127.0.0.1:${PORTA}/api/vivo`, { origin: BASE });
    const f = new Finto(ws, k);
    await new Promise((ok, no) => ws.on("open", ok).on("error", no));
    f.manda({ t: "ciao", chiave: k, ...p, x: 5, y: 5, dentro: false });
    if (!chiave || chiave.length === 64) f.id = (await f.aspetta("benvenuto")).id;
    return f;
  }
  manda(x: unknown) {
    this.ws.send(JSON.stringify(x));
  }
  /** Il primo messaggio di quel tipo; lo toglie dalla fila. */
  async aspetta<T extends DaServer["t"]>(t: T, se: (m: DaServer & { t: T }) => boolean = () => true): Promise<DaServer & { t: T }> {
    for (let i = 0; i < 150; i++) {
      const k = this.ricevuti.findIndex((m) => m.t === t && se(m as never));
      if (k >= 0) return this.ricevuti.splice(k, 1)[0] as never;
      await new Promise((r) => setTimeout(r, 20));
    }
    throw new Error(`Mai arrivato: ${t}. In fila: ${JSON.stringify(this.ricevuti).slice(0, 400)}`);
  }
}
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

prova("il server rifiuta ciò che non torna", () => {
  expect(leggiMessaggio("{")).toBeNull();
  expect(leggiMessaggio('{"t":"gesto","g":"parolaccia"}')).toBeNull();
  expect(leggiMessaggio('{"t":"pos","x":1e9,"y":0,"dentro":false}')).toBeNull();
  expect(leggiMessaggio('{"t":"suona","a":"1 OR 1=1"}')).toBeNull();
  expect(leggiCasa({ livello: 0, porta: "aperta", arredi: [{ tipo: "letto", x: 9, y: 0 }] })).toBeNull();
  expect(leggiCasa({ livello: 0, porta: "aperta", arredi: [{ tipo: "pianta", x: 1, y: 1 }, { tipo: "pianta", x: 1, y: 1 }] })).toBeNull();
  expect(leggiCasa({ livello: 0, porta: "aperta", arredi: [{ tipo: "pianta", x: 1, y: 1 }] })?.arredi).toHaveLength(1);
});

it("si entra solo con il codice della città, da questo sito e con un pelosetto valido", async () => {
  expect((await entra(profilo(1), "sbagliato")).status).toBe(403);
  expect((await entra(profilo(1), "PROVA-1", { origin: "https://altro.example" })).status).toBe(403);
  expect((await entra({ ...profilo(1), codice: "PELO1.x.0000000" })).status).toBe(400);
  const r = await entra(profilo(1));
  expect(r.status).toBe(201);
  const { chiave } = (await r.json()) as { chiave: string };
  // Nel database resta solo l'impronta.
  expect(JSON.stringify((await sql.query("SELECT * FROM giocatori")).rows)).not.toContain(chiave);
  const falso = await Finto.apri(profilo(1), "f".repeat(63) + "0").catch(() => null);
  expect(falso).toBeNull();
  let ultimo = 0;
  for (let i = 0; i < 22; i++) ultimo = (await entra(profilo(1), "x", { "x-forwarded-for": "9.9.9.9" })).status;
  expect(ultimo).toBe(429);
});

it("serve il gioco con il segno del server e non esce dalla sua cartella", async () => {
  const r = await fetch(`${BASE}/`);
  expect(await r.text()).toContain("pelosetti-server");
  expect(r.headers.get("content-security-policy")).toContain("default-src 'none'");
  for (const v of ["/../package.json", "/%2e%2e/package.json", "/..%2f.env", "/.env"]) expect((await fetch(BASE + v)).status).toBe(404);
  expect((await fetch(`${BASE}/%`)).status).toBe(400);
});

it("ci si vede camminare, si suona, si entra se l'altro accetta e la casa piena non fa entrare", async () => {
  // Livello 1: tre posti, padrone compreso.
  const [a, b, c, d] = [await Finto.apri(profilo(11)), await Finto.apri(profilo(12)), await Finto.apri(profilo(13)), await Finto.apri(profilo(14))];
  expect((await a.aspetta("giocatore", (m) => m.g.id === b.id)).g.online).toBe(true);
  b.manda({ t: "pos", x: 7.25, y: 3, dentro: false });
  expect((await a.aspetta("pos")).p).toContainEqual([b.id, 7.25, 3, 0]);
  a.manda({ t: "gesto", g: "ciao" });
  expect((await b.aspetta("gesto")).da).toBe(a.id);

  for (const x of [b, c]) {
    x.manda({ t: "suona", a: a.id });
    expect((await a.aspetta("suonano")).da).toBe(x.id);
    a.manda({ t: "rispondi", a: x.id, si: true });
    expect((await x.aspetta("porta")).esito).toBe("entra");
  }
  const s = (await c.aspetta("stanza")).s!;
  expect(s.dentro.map((x) => x.id).sort()).toEqual([b.id, c.id].sort());
  expect(new Set(s.dentro.map((x) => `${x.x},${x.y}`)).size).toBe(2);
  d.manda({ t: "suona", a: a.id });
  expect((await d.aspetta("porta")).esito).toBe("piena");

  a.manda({ t: "raggiungi" });
  await b.aspetta("stanza", (m) => m.s?.dentro.length === 3);
  b.manda({ t: "cella", x: 0, y: 0 });
  await c.aspetta("stanza", (m) => !!m.s?.dentro.some((x) => x.id === b.id && x.x === 0 && x.y === 0));
  // Casella occupata e gesti solo in stanza.
  c.manda({ t: "cella", x: 0, y: 0 });
  c.manda({ t: "gesto", g: "risata" });
  expect((await b.aspetta("gesto")).stanza).toBe(true);
  expect(d.ricevuti.some((m) => m.t === "gesto" && m.g === "risata")).toBe(false);

  // Un mobile finisce sopra a chi è dentro: si sposta.
  a.manda({ t: "profilo", ...profilo(11, { arredi: [{ uid: 1, tipo: "pianta", x: 0, y: 0 }] }) });
  await b.aspetta("stanza", (m) => !!m.s && !m.s.dentro.some((x) => x.x === 0 && x.y === 0));
  // Porta chiusa: fuori tutti, e non si entra più.
  a.manda({ t: "profilo", ...profilo(11, { porta: "chiusa" }) });
  expect((await b.aspetta("stanza", (m) => m.s === null)).perche).toBe("padrone");
  b.manda({ t: "suona", a: a.id });
  expect((await b.aspetta("porta")).esito).toBe("chiusa");
  a.manda({ t: "profilo", ...profilo(11, { porta: "aperta" }) });
  await b.aspetta("giocatore", (m) => m.g.casa.porta === "aperta");
  b.manda({ t: "suona", a: a.id });
  expect((await b.aspetta("porta")).esito).toBe("entra");
  for (const x of [a, b, c, d]) x.ws.close();
});

it("dopo un no non si insiste; chi blocca sparisce; chi non c'è trova il biglietto", async () => {
  const [a, b] = [await Finto.apri(profilo(21)), await Finto.apri(profilo(22))];
  b.manda({ t: "suona", a: a.id });
  await a.aspetta("suonano");
  a.manda({ t: "rispondi", a: b.id, si: false });
  expect((await b.aspetta("porta")).esito).toBe("no");
  b.manda({ t: "suona", a: a.id });
  expect((await b.aspetta("porta")).esito).toBe("aspetta");
  // Nessuno può farsi aprire rispondendo al posto del padrone.
  b.manda({ t: "rispondi", a: b.id, si: true });

  const c = await Finto.apri(profilo(23)), chiave = c.chiave;
  await sql.query("UPDATE giocatori SET visto = now() WHERE id = $1", [c.id]);
  // Si toglie subito, senza aspettare i secondi di grazia.
  await fetch(`${BASE}/api/io`, { method: "DELETE", headers: { origin: BASE, authorization: `Bearer ${chiave}` } });
  await pausa(100);
  expect(c.chiuso).toBe(4001);
  expect((await sql.query("SELECT 1 FROM giocatori WHERE id = $1", [c.id])).rowCount).toBe(0);
  await b.aspetta("via", (m) => m.id === c.id);

  const assente = (await sql.query<{ id: string }>("INSERT INTO giocatori (chiave, nome, profilo) VALUES ('x', 'Assente', $1) RETURNING id", [profilo(24)])).rows[0]!.id;
  for (let i = 0; i < 2; i++) {
    b.manda({ t: "suona", a: assente });
    expect((await b.aspetta("porta")).esito).toBe("assente");
  }
  expect((await sql.query("SELECT esito FROM visite WHERE a = $1", [assente])).rows).toEqual([{ esito: "assente" }]);

  a.manda({ t: "blocca", a: b.id });
  await b.aspetta("via", (m) => m.id === a.id);
  b.manda({ t: "suona", a: a.id });
  expect((await b.aspetta("porta")).esito).toBe("impossibile");
  b.ricevuti = [];
  a.manda({ t: "pos", x: 1, y: 1, dentro: false });
  a.manda({ t: "gesto", g: "ciao" });
  await pausa(500);
  expect(b.ricevuti.filter((m) => m.t === "pos" || m.t === "gesto")).toEqual([]);
  a.ws.close();
  b.ws.close();
});

it("una caduta di linea breve non fa sparire nessuno e la seconda finestra chiude la prima", async () => {
  const [a, b] = [await Finto.apri(profilo(31, { porta: "aperta" })), await Finto.apri(profilo(32))];
  b.manda({ t: "suona", a: a.id });
  await b.aspetta("stanza");
  a.ws.terminate();
  await pausa(300);
  const a2 = await Finto.apri(profilo(31, { porta: "aperta" }), a.chiave);
  expect(a2.id).toBe(a.id);
  expect(b.ricevuti.some((m) => m.t === "parte" || (m.t === "stanza" && !m.s))).toBe(false);
  await a2.aspetta("stanza");
  const a3 = await Finto.apri(profilo(31), a.chiave);
  await pausa(100);
  expect(a2.chiuso).toBe(4002);
  // Un fiume di messaggi viene tagliato, gli altri restano collegati.
  for (let i = 0; i < 400; i++) a3.manda({ t: "gesto", g: "ciao" });
  await pausa(600);
  expect(a3.chiuso).not.toBe(0);
  expect(b.chiuso).toBe(0);
  b.ws.close();
});
