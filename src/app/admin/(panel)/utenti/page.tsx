import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { UsersView } from "./UsersView";

export const metadata: Metadata = { title: "Utenti" };

export default async function UtentiPage() {
  const me = await requireUser();
  const users = await db.utente.findMany({ orderBy: [{ attivo: "desc" }, { nome: "asc" }] });
  return (
    <UsersView
      meId={me.id}
      users={users.map((u) => ({ id: u.id, nome: u.nome, email: u.email, attivo: u.attivo, ultimoAccesso: u.ultimoAccesso?.toISOString() ?? "" }))}
    />
  );
}
