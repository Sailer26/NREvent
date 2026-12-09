"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/admin/result";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function createKit(): Promise<ActionResult<{ id: string }>> {
  await requireUser();
  const k = await db.kit.create({ data: { nome: "Nuovo kit" } });
  refresh();
  return ok("Kit creato: aggiungi gli articoli", { id: k.id });
}

const kitSchema = z.object({
  nome: z.string().trim().min(1, "Indica il nome del kit").max(120),
  descrizione: z.string().trim().max(500),
  prezzoKit: z.number().int().min(0).max(100_000_000).nullable(),
});

export async function updateKit(id: string, input: z.input<typeof kitSchema>): Promise<ActionResult> {
  await requireUser();
  const p = kitSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Dati non validi.");
  await db.kit.update({ where: { id }, data: p.data });
  refresh();
  return ok("Kit salvato");
}

export async function setKitItem(kitId: string, articoloId: string, quantita: number): Promise<ActionResult> {
  await requireUser();
  const q = Math.floor(quantita);
  if (!Number.isFinite(q) || q < 0 || q > 999) return fail("Quantità non valida.");
  const [kit, art] = await Promise.all([db.kit.findUnique({ where: { id: kitId } }), db.articolo.findUnique({ where: { id: articoloId } })]);
  if (!kit || !art) return fail("Kit o articolo non trovato.");
  if (q === 0) {
    await db.kitRiga.deleteMany({ where: { kitId, articoloId } });
    refresh();
    return ok(`${art.nome} rimosso dal kit`);
  }
  await db.kitRiga.upsert({ where: { kitId_articoloId: { kitId, articoloId } }, create: { kitId, articoloId, quantita: q }, update: { quantita: q } });
  refresh();
  return ok("");
}

export async function duplicateKit(id: string): Promise<ActionResult<{ id: string }>> {
  await requireUser();
  const k = await db.kit.findUnique({ where: { id }, include: { righe: true } });
  if (!k) return fail("Kit non trovato.");
  const c = await db.kit.create({
    data: {
      nome: `${k.nome} (copia)`,
      descrizione: k.descrizione,
      prezzoKit: k.prezzoKit,
      righe: { create: k.righe.map((r) => ({ articoloId: r.articoloId, quantita: r.quantita })) },
    },
  });
  refresh();
  return ok(`Creata copia di ${k.nome}`, { id: c.id });
}

export async function deleteKit(id: string): Promise<ActionResult> {
  await requireUser();
  const k = await db.kit.findUnique({ where: { id } });
  if (!k) return fail("Kit non trovato.");
  // Le voci già inserite nei preventivi restano (descrizione e prezzo sono copiati), perdono solo il legame col kit.
  await db.kit.delete({ where: { id } });
  refresh();
  return ok(`${k.nome} eliminato`);
}
