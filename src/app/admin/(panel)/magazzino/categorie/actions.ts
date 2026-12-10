"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/admin/result";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";

const schema = z.object({
  nome: z.string().trim().min(1, "Indica il nome").max(60),
  prefisso: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,5}$/, "Prefisso: da 2 a 5 lettere o cifre (es. AUD)"),
  descrizione: z.string().trim().max(200),
  pubblica: z.boolean(),
});

async function uniqueSlug(nome: string, excludeId?: string) {
  const base = slugify(nome);
  let slug = base;
  for (let i = 2; await db.categoria.findFirst({ where: { slug, id: excludeId ? { not: excludeId } : undefined } }); i++) slug = `${base}-${i}`;
  return slug;
}

async function prefixTaken(prefisso: string, excludeId?: string) {
  return !!(await db.categoria.findFirst({ where: { prefisso, id: excludeId ? { not: excludeId } : undefined } }));
}

export async function createCategory(input: z.input<typeof schema>): Promise<ActionResult<{ id: string }>> {
  await requireUser();
  const p = schema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Dati non validi.");
  if (await prefixTaken(p.data.prefisso)) return fail(`Il prefisso ${p.data.prefisso} è già usato da un'altra categoria.`);
  const last = await db.categoria.aggregate({ _max: { ordine: true } });
  const c = await db.categoria.create({ data: { ...p.data, slug: await uniqueSlug(p.data.nome), ordine: (last._max.ordine ?? -1) + 1 } });
  refresh();
  return ok(`Categoria ${c.nome} creata`, { id: c.id });
}

export async function updateCategory(id: string, input: z.input<typeof schema>): Promise<ActionResult> {
  await requireUser();
  const p = schema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Dati non validi.");
  const cur = await db.categoria.findUnique({ where: { id } });
  if (!cur) return fail("Categoria non trovata.");
  if (await prefixTaken(p.data.prefisso, id)) return fail(`Il prefisso ${p.data.prefisso} è già usato da un'altra categoria.`);
  // L'indirizzo nel catalogo segue il nome.
  const slug = p.data.nome !== cur.nome ? await uniqueSlug(p.data.nome, id) : cur.slug;
  await db.categoria.update({ where: { id }, data: { ...p.data, slug } });
  refresh();
  return ok(`Categoria ${p.data.nome} salvata`);
}

/** Sposta la categoria di una posizione nell'ordine (sito, filtri, elenchi). */
export async function moveCategory(id: string, dir: -1 | 1): Promise<ActionResult> {
  await requireUser();
  const all = await db.categoria.findMany({ orderBy: [{ ordine: "asc" }, { nome: "asc" }], select: { id: true } });
  const i = all.findIndex((c) => c.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) return ok("");
  [all[i], all[j]] = [all[j], all[i]];
  await db.$transaction(all.map((c, n) => db.categoria.update({ where: { id: c.id }, data: { ordine: n } })));
  refresh();
  return ok("");
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  await requireUser();
  const c = await db.categoria.findUnique({ where: { id }, select: { nome: true, _count: { select: { articoli: true } } } });
  if (!c) return fail("Categoria non trovata.");
  if (c._count.articoli > 0) return fail(`${c.nome} contiene ${c._count.articoli} ${c._count.articoli === 1 ? "articolo" : "articoli"}: spostali in un'altra categoria prima di eliminarla.`);
  await db.categoria.delete({ where: { id } });
  refresh();
  return ok(`Categoria ${c.nome} eliminata`);
}
