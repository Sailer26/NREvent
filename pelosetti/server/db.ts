import { createHash } from "node:crypto";
import pg from "pg";
import inizio from "./migrazioni/001_inizio.sql?raw";
import type { Profilo, Visita } from "../src/rete/protocollo";

/** In ordine: si aggiunge in fondo, non si tocca mai ciò che è già uscito. */
const MIGRAZIONI: [nome: string, sql: string][] = [["001_inizio", inizio]];
/** Dopo tanto silenzio i dati si cancellano da soli. */
const GIORNI_INATTIVI = 180;
const GIORNI_VISITE = 60;

export const impronta = (chiave: string) => createHash("sha256").update(chiave).digest();
export interface Riga {
  id: string;
  profilo: Profilo;
}

export class Db {
  readonly pool: pg.Pool;
  constructor(url: string) {
    this.pool = new pg.Pool({ connectionString: url, max: 8, connectionTimeoutMillis: 5000 });
    // Una connessione inattiva può cadere (riavvio di Postgres): il pool ne apre un'altra.
    this.pool.on("error", (e) => console.error("Connessione al database persa:", e.message));
  }

  async migra(): Promise<string[]> {
    const c = await this.pool.connect(), fatte: string[] = [];
    try {
      await c.query("BEGIN");
      await c.query("SELECT pg_advisory_xact_lock(740112)");
      await c.query("CREATE TABLE IF NOT EXISTS migrazioni (nome text PRIMARY KEY, quando timestamptz NOT NULL DEFAULT now())");
      const gia = new Set((await c.query<{ nome: string }>("SELECT nome FROM migrazioni")).rows.map((r) => r.nome));
      for (const [nome, sql] of MIGRAZIONI) if (!gia.has(nome)) {
        await c.query(sql);
        await c.query("INSERT INTO migrazioni (nome) VALUES ($1)", [nome]);
        fatte.push(nome);
      }
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK").catch(() => {});
      throw e;
    } finally {
      c.release();
    }
    return fatte;
  }

  async vivo(): Promise<boolean> {
    return this.pool.query("SELECT 1").then(() => true, () => false);
  }
  async crea(chiave: string, nome: string, p: Profilo): Promise<string> {
    return (await this.pool.query<{ id: string }>("INSERT INTO giocatori (chiave, nome, profilo) VALUES ($1, $2, $3) RETURNING id", [impronta(chiave), nome, p])).rows[0]!.id;
  }
  async cerca(chiave: string): Promise<{ id: string; sospeso: boolean } | null> {
    return (await this.pool.query<{ id: string; sospeso: boolean }>("SELECT id, sospeso FROM giocatori WHERE chiave = $1", [impronta(chiave)])).rows[0] ?? null;
  }
  async aggiorna(id: string, nome: string, p: Profilo) {
    await this.pool.query("UPDATE giocatori SET nome = $2, profilo = $3, visto = now() WHERE id = $1", [id, nome, p]);
  }
  async elimina(id: string): Promise<boolean> {
    return !!(await this.pool.query("DELETE FROM giocatori WHERE id = $1", [id])).rowCount;
  }
  /** Chi si è visto di recente, senza chi è bloccato o sospeso. */
  async vicini(id: string): Promise<Riga[]> {
    return (await this.pool.query<Riga>(
      `SELECT id, profilo FROM giocatori g WHERE id <> $1 AND NOT sospeso AND visto > now() - interval '30 days'
       AND NOT EXISTS (SELECT 1 FROM blocchi WHERE (chi = $1 AND bloccato = g.id) OR (chi = g.id AND bloccato = $1))
       ORDER BY visto DESC LIMIT 60`, [id])).rows;
  }
  async bloccati(id: string): Promise<string[]> {
    return (await this.pool.query<{ x: string }>("SELECT bloccato AS x FROM blocchi WHERE chi = $1 UNION SELECT chi FROM blocchi WHERE bloccato = $1", [id])).rows.map((r) => r.x);
  }
  /** Falso se l'altro non esiste. */
  async blocca(chi: string, altro: string): Promise<boolean> {
    return !!(await this.pool.query("INSERT INTO blocchi (chi, bloccato) SELECT $1, id FROM giocatori WHERE id = $2 ON CONFLICT DO NOTHING", [chi, altro])).rowCount;
  }
  async segnaVisita(da: string, a: string, esito: Visita["esito"]): Promise<boolean> {
    // Un solo biglietto al giorno dalla stessa persona.
    return !!(await this.pool.query(
      `INSERT INTO visite (da, a, esito) SELECT $1, id, $3 FROM giocatori WHERE id = $2
       AND ($3 = 'entrato' OR NOT EXISTS (SELECT 1 FROM visite WHERE da = $1 AND a = $2 AND esito = 'assente' AND quando > now() - interval '1 day'))`, [da, a, esito])).rowCount;
  }
  async visiteNuove(a: string): Promise<Visita[]> {
    return (await this.pool.query<{ da: string; nome: string; esito: Visita["esito"]; quando: Date }>(
      `SELECT v.da, g.nome, v.esito, v.quando FROM visite v JOIN giocatori g ON g.id = v.da WHERE v.a = $1 AND NOT v.letta AND NOT g.sospeso
       AND NOT EXISTS (SELECT 1 FROM blocchi WHERE (chi = $1 AND bloccato = v.da) OR (chi = v.da AND bloccato = $1))
       ORDER BY v.quando DESC LIMIT 30`, [a])).rows.map((r) => ({ ...r, quando: r.quando.toISOString() }));
  }
  async visiteLette(a: string) {
    await this.pool.query("UPDATE visite SET letta = true WHERE a = $1 AND NOT letta", [a]);
  }
  async pulisci(): Promise<number> {
    await this.pool.query("DELETE FROM visite WHERE quando < now() - make_interval(days => $1)", [GIORNI_VISITE]);
    return (await this.pool.query("DELETE FROM giocatori WHERE NOT sospeso AND visto < now() - make_interval(days => $1)", [GIORNI_INATTIVI])).rowCount ?? 0;
  }
}
