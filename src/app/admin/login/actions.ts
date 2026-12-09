"use server";

import { redirect } from "next/navigation";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { clientIp } from "@/lib/spam";

// Tentativi falliti per IP ed email, in memoria (un solo container).
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;
const fails = new Map<string, number[]>();
const recent = (k: string) => (fails.get(k) ?? []).filter((t) => Date.now() - t < WINDOW_MS);

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const keys = [`ip:${await clientIp()}`, `email:${email}`];
  if (keys.some((k) => recent(k).length >= MAX_FAILS)) {
    return { error: "Troppi tentativi. Riprova tra 15 minuti." };
  }
  const user = email ? await db.utente.findUnique({ where: { email } }) : null;
  // Verifica comunque una password, così i tempi non rivelano se l'email esiste.
  const ok = await verifyPassword(password, user?.passwordHash ?? "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAA");
  if (!user || !user.attivo || !ok) {
    for (const k of keys) fails.set(k, [...recent(k), Date.now()]);
    return { error: "Email o password non corrette." };
  }
  for (const k of keys) fails.delete(k);
  await createSession(user.id);
  redirect("/admin/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
