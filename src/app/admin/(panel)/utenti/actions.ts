"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/admin/result";
import { hashPassword, PASSWORD_MIN, verifyPassword } from "@/lib/auth/password";
import { createSession, requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

// Senza caratteri ambigui (0/O, 1/l/I), da dettare a voce o copiare.
function tempPassword(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(14);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

const newUser = z.object({
  email: z.string().trim().toLowerCase().email("Email non valida").max(200),
  nome: z.string().trim().min(1, "Indica il nome").max(80),
});

export async function createUser(input: z.input<typeof newUser>): Promise<ActionResult<{ password: string }>> {
  await requireUser();
  const p = newUser.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Dati non validi.");
  if (await db.utente.findUnique({ where: { email: p.data.email } })) return fail("Esiste già un utente con questa email.");
  const password = tempPassword();
  await db.utente.create({ data: { ...p.data, passwordHash: await hashPassword(password) } });
  refresh();
  return ok(`Utente ${p.data.nome} creato`, { password });
}

export async function resetPassword(id: string): Promise<ActionResult<{ password: string }>> {
  const me = await requireUser();
  if (id === me.id) return fail("Per la tua password usa «Cambia password».");
  const u = await db.utente.findUnique({ where: { id } });
  if (!u) return fail("Utente non trovato.");
  const password = tempPassword();
  await db.$transaction([
    db.utente.update({ where: { id }, data: { passwordHash: await hashPassword(password) } }),
    db.sessione.deleteMany({ where: { utenteId: id } }),
  ]);
  refresh();
  return ok(`Nuova password per ${u.nome}`, { password });
}

export async function setUserActive(id: string, attivo: boolean): Promise<ActionResult> {
  const me = await requireUser();
  if (id === me.id) return fail("Non puoi disattivare il tuo utente.");
  const u = await db.utente.findUnique({ where: { id } });
  if (!u) return fail("Utente non trovato.");
  if (!attivo) {
    const active = await db.utente.count({ where: { attivo: true } });
    if (active <= 1) return fail("Deve restare almeno un utente attivo.");
  }
  await db.$transaction([
    db.utente.update({ where: { id }, data: { attivo } }),
    ...(attivo ? [] : [db.sessione.deleteMany({ where: { utenteId: id } })]),
  ]);
  refresh();
  return ok(attivo ? `${u.nome} riattivato` : `${u.nome} disattivato: non può più accedere`);
}

export async function changeOwnPassword(current: string, next: string): Promise<ActionResult> {
  const me = await requireUser();
  if (next.length < PASSWORD_MIN) return fail(`La nuova password deve avere almeno ${PASSWORD_MIN} caratteri.`);
  if (next.length > 200) return fail("Password troppo lunga.");
  const u = await db.utente.findUnique({ where: { id: me.id } });
  if (!u || !(await verifyPassword(current, u.passwordHash))) return fail("La password attuale non è corretta.");
  await db.$transaction([
    db.utente.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(next) } }),
    // Chiude le sessioni aperte altrove; questa viene ricreata subito sotto.
    db.sessione.deleteMany({ where: { utenteId: me.id } }),
  ]);
  await createSession(me.id);
  return ok("Password cambiata. Le altre sessioni sono state chiuse.");
}
