"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/admin/result";
import { requireUser } from "@/lib/auth/session";
import { clientLabel } from "@/lib/clients";
import { db } from "@/lib/db";

const clientSchema = z
  .object({
    nome: z.string().trim().max(120),
    azienda: z.string().trim().max(160),
    email: z.union([z.literal(""), z.string().trim().max(200).email("Email non valida")]),
    telefono: z.string().trim().max(40),
    via: z.string().trim().max(120),
    cap: z.string().trim().max(16),
    localita: z.string().trim().max(80),
    paese: z.string().trim().toUpperCase().max(2).default("CH"),
    note: z.string().trim().max(2000),
  })
  .refine((c) => c.nome || c.azienda, { message: "Indica il nome o l'azienda" });

export type ClientInput = z.input<typeof clientSchema>;

export async function createClient(input: ClientInput): Promise<ActionResult<{ id: string }>> {
  await requireUser();
  const p = clientSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Dati non validi.");
  const c = await db.cliente.create({ data: { ...p.data, paese: p.data.paese || "CH" } });
  refresh();
  return ok(`Cliente creato: ${clientLabel(c)}`, { id: c.id });
}

export async function updateClient(id: string, input: ClientInput): Promise<ActionResult> {
  await requireUser();
  const p = clientSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Dati non validi.");
  const found = await db.cliente.findUnique({ where: { id }, select: { id: true } });
  if (!found) return fail("Cliente non trovato.");
  await db.cliente.update({ where: { id }, data: { ...p.data, paese: p.data.paese || "CH" } });
  refresh();
  return ok("Dati del cliente salvati");
}

export async function deleteClient(id: string): Promise<ActionResult> {
  await requireUser();
  const c = await db.cliente.findUnique({ where: { id } });
  if (!c) return fail("Cliente non trovato.");
  // Preventivi e fatture restano: hanno una copia dei dati del cliente.
  await db.cliente.delete({ where: { id } });
  refresh();
  return ok(`Cliente eliminato: ${clientLabel(c)}`);
}
