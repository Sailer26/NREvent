"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { TipoMovimento } from "@/generated/prisma/enums";
import { fail, ok, type ActionResult } from "@/lib/admin/result";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { deleteImage } from "@/lib/media";
import { slugify } from "@/lib/slug";


async function uniqueSlug(base: string, excludeId?: string) {
  let slug = slugify(base);
  for (let i = 2; await db.articolo.findFirst({ where: { slug, id: excludeId ? { not: excludeId } : undefined } }); i++) slug = `${slugify(base)}-${i}`;
  return slug;
}

export async function createArticle(categoriaId?: string): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  const cat =
    (categoriaId && (await db.categoria.findUnique({ where: { id: categoriaId } }))) ||
    (await db.categoria.findFirst({ orderBy: [{ ordine: "asc" }, { nome: "asc" }] }));
  if (!cat) return fail("Crea prima una categoria (Magazzino → Categorie).");
  const prefix = cat.prefisso;
  const last = await db.articolo.findMany({ where: { codice: { startsWith: `${prefix}-` } }, select: { codice: true } });
  const n = Math.max(0, ...last.map((a) => Number(a.codice.slice(prefix.length + 1)) || 0)) + 1;
  const codice = `${prefix}-${String(n).padStart(3, "0")}`;
  const a = await db.articolo.create({
    data: {
      codice,
      slug: await uniqueSlug(`nuovo-articolo-${codice}`),
      nome: "Nuovo articolo",
      categoriaId: cat.id,
      pubblico: false,
      quantitaTotale: 0,
      ordine: 999,
      movimenti: { create: { tipo: "MODIFICA", quantita: 0, nota: "Articolo creato", utente: user.nome } },
    },
  });
  refresh();
  return ok(`Articolo ${codice} creato: completa la scheda (non è visibile sul sito finché non lo pubblichi)`, { id: a.id });
}

const articleSchema = z.object({
  nome: z.string().trim().min(1, "Indica il nome").max(120),
  categoriaId: z.string().min(1, "Scegli la categoria"),
  descrizione: z.string().trim().max(300),
  dettaglio: z.string().trim().max(3000),
  specifiche: z.string().max(3000),
  prezzoGiorno: z.number().int().min(0).max(100_000_000),
  posizione: z.string().trim().max(120),
  pubblico: z.boolean(),
});

export async function updateArticle(id: string, input: z.input<typeof articleSchema>): Promise<ActionResult> {
  const user = await requireUser();
  const p = articleSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Dati non validi.");
  const cur = await db.articolo.findUnique({ where: { id } });
  if (!cur) return fail("Articolo non trovato.");
  const d = p.data;
  // "Etichetta: valore" una per riga.
  const specifiche = d.specifiche
    .split("\n")
    .map((l) => l.split(":"))
    .filter((parts) => parts.length >= 2 && parts[0].trim())
    .map(([k, ...v]) => ({ etichetta: k.trim(), valore: v.join(":").trim() }));
  const slug = d.nome !== cur.nome ? await uniqueSlug(d.nome, id) : cur.slug;
  const changes: string[] = [];
  if (d.prezzoGiorno !== cur.prezzoGiorno) changes.push("prezzo");
  if (d.nome !== cur.nome) changes.push("nome");
  if (d.pubblico !== cur.pubblico) changes.push(d.pubblico ? "pubblicato sul sito" : "nascosto dal sito");
  if (d.categoriaId !== cur.categoriaId) {
    const cat = await db.categoria.findUnique({ where: { id: d.categoriaId }, select: { nome: true } });
    if (!cat) return fail("Categoria non trovata.");
    changes.push(`categoria ${cat.nome}`);
  }
  await db.articolo.update({
    where: { id },
    data: {
      ...d,
      specifiche,
      slug,
      movimenti: changes.length ? { create: { tipo: "MODIFICA", quantita: 0, nota: `Modificato: ${changes.join(", ")}`, utente: user.nome } } : undefined,
    },
  });
  refresh();
  return ok("Scheda articolo salvata");
}

const LABEL: Record<Exclude<TipoMovimento, "MODIFICA">, string> = {
  USCITA: "Uscita",
  RIENTRO: "Rientro",
  CARICO: "Carico",
  SCARICO: "Scarico",
  RIPARAZIONE: "In riparazione",
  RIPARATO: "Rientro da riparazione",
};

export async function moveStock(id: string, tipo: Exclude<TipoMovimento, "MODIFICA">, quantita: number, nota = ""): Promise<ActionResult> {
  const user = await requireUser();
  if (!(tipo in LABEL)) return fail("Movimento non valido.");
  const q = Math.floor(quantita);
  if (!q || q < 1 || q > 9999) return fail("Quantità non valida.");
  const a = await db.articolo.findUnique({ where: { id } });
  if (!a) return fail("Articolo non trovato.");
  const liberi = a.quantitaTotale - a.fuoriSede - a.inRiparazione;
  const pz = (n: number) => `${n} ${n === 1 ? "pezzo" : "pezzi"}`;
  let data: { quantitaTotale?: number; fuoriSede?: number; inRiparazione?: number };
  switch (tipo) {
    case "USCITA":
      if (q > liberi) return fail(`Disponibili in sede solo ${pz(liberi)}.`);
      data = { fuoriSede: a.fuoriSede + q };
      break;
    case "RIENTRO":
      if (q > a.fuoriSede) return fail(`Fuori sede solo ${pz(a.fuoriSede)}.`);
      data = { fuoriSede: a.fuoriSede - q };
      break;
    case "CARICO":
      data = { quantitaTotale: a.quantitaTotale + q };
      break;
    case "SCARICO":
      if (q > liberi) return fail(`Si possono rimuovere solo pezzi in sede: ${pz(liberi)}.`);
      data = { quantitaTotale: a.quantitaTotale - q };
      break;
    case "RIPARAZIONE":
      if (q > liberi) return fail(`Disponibili in sede solo ${pz(liberi)}.`);
      data = { inRiparazione: a.inRiparazione + q };
      break;
    case "RIPARATO":
      if (q > a.inRiparazione) return fail(`In riparazione solo ${pz(a.inRiparazione)}.`);
      data = { inRiparazione: a.inRiparazione - q };
      break;
  }
  await db.articolo.update({
    where: { id },
    data: { ...data, movimenti: { create: { tipo, quantita: q, nota: nota.trim().slice(0, 200), utente: user.nome } } },
  });
  refresh();
  return ok(`${LABEL[tipo]} · ${pz(q)}: ${a.nome}`);
}

export async function deleteArticle(id: string): Promise<ActionResult> {
  await requireUser();
  const a = await db.articolo.findUnique({ where: { id }, select: { nome: true, immagini: true, _count: { select: { righe: true, righeKit: true } } } });
  if (!a) return fail("Articolo non trovato.");
  if (a._count.righe > 0 || a._count.righeKit > 0) return fail("L'articolo è usato in preventivi o kit: nascondilo dal sito invece di eliminarlo.");
  await db.articolo.delete({ where: { id } });
  await Promise.all(a.immagini.map(deleteImage));
  refresh();
  return ok(`${a.nome} eliminato`);
}

// Foto: il caricamento passa da /admin/api/immagini/[id] (vedi lì perché); qui ordine e rimozione.

export async function removeImage(id: string, name: string): Promise<ActionResult> {
  await requireUser();
  const a = await db.articolo.findUnique({ where: { id }, select: { immagini: true } });
  if (!a?.immagini.includes(name)) return fail("Foto non trovata.");
  await db.articolo.update({ where: { id }, data: { immagini: a.immagini.filter((n) => n !== name) } });
  await deleteImage(name);
  refresh();
  return ok("Foto rimossa");
}

/** Sposta una foto di una posizione (-1 prima, +1 dopo). La prima è quella mostrata nel catalogo. */
export async function moveImage(id: string, name: string, dir: -1 | 1): Promise<ActionResult> {
  await requireUser();
  const a = await db.articolo.findUnique({ where: { id }, select: { immagini: true } });
  const i = a?.immagini.indexOf(name) ?? -1;
  if (!a || i < 0) return fail("Foto non trovata.");
  const j = i + dir;
  if (j < 0 || j >= a.immagini.length) return ok("");
  const list = [...a.immagini];
  [list[i], list[j]] = [list[j], list[i]];
  await db.articolo.update({ where: { id }, data: { immagini: list } });
  refresh();
  return ok(j === 0 ? "Foto principale cambiata" : "");
}
