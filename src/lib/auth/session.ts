import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export const SESSION_COOKIE = "nr_admin";
const DURATION_MS = 14 * 24 * 60 * 60 * 1000; // 14 giorni

export type AdminUser = { id: string; nome: string; email: string };

const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export async function createSession(utenteId: string) {
  const token = randomBytes(32).toString("base64url");
  const scade = new Date(Date.now() + DURATION_MS);
  await db.sessione.create({ data: { tokenHash: hashToken(token), utenteId, scade } });
  await db.utente.update({ where: { id: utenteId }, data: { ultimoAccesso: new Date() } });
  // Pulizia delle sessioni scadute.
  await db.sessione.deleteMany({ where: { scade: { lt: new Date() } } });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: scade,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.sessione.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}

/** Utente collegato, o null. Legge il cookie: va usato dentro <Suspense> o in Server Actions. */
export async function getUser(): Promise<AdminUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const s = await db.sessione.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { scade: true, utente: { select: { id: true, nome: true, email: true, attivo: true } } },
  });
  if (!s || s.scade < new Date() || !s.utente.attivo) return null;
  const { id, nome, email } = s.utente;
  return { id, nome, email };
}

/** Per pagine e Server Actions dell'admin: senza sessione valida rimanda al login. */
export async function requireUser(): Promise<AdminUser> {
  const u = await getUser();
  if (!u) redirect("/admin/login");
  return u;
}
