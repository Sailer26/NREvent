import "server-only";
import { connection } from "next/server";
import { db } from "@/lib/db";

const catSel = { select: { nome: true, slug: true } } as const;
// Sul sito: articoli pubblicati, in categorie visibili.
const visible = { pubblico: true, categoria: { pubblica: true } } as const;

// Letture del catalogo pubblico. `connection()`: i dati si leggono a ogni richiesta,
// non durante la build (che non ha accesso al database).
export async function getPublicArticles() {
  await connection();
  return db.articolo.findMany({
    where: visible,
    orderBy: [{ ordine: "asc" }, { nome: "asc" }],
    select: { id: true, slug: true, nome: true, categoria: catSel, descrizione: true, immagini: true },
  });
}

export async function getPublicArticle(slug: string) {
  await connection();
  return db.articolo.findFirst({ where: { slug, ...visible }, include: { categoria: catSel } });
}

/** Articoli "spesso richiesti insieme": prima quelli nei kit con questo articolo, poi la stessa categoria. */
export async function getRelated(articoloId: string, categoriaId: string, limit = 3) {
  const kitMates = await db.kitRiga.findMany({
    where: { kit: { righe: { some: { articoloId } } }, articoloId: { not: articoloId }, articolo: visible },
    select: { articolo: { select: { id: true, slug: true, nome: true, categoria: catSel } } },
  });
  const seen = new Map(kitMates.map((r) => [r.articolo.id, r.articolo]));
  if (seen.size < limit) {
    const same = await db.articolo.findMany({
      where: { ...visible, categoriaId, id: { not: articoloId } },
      select: { id: true, slug: true, nome: true, categoria: catSel },
      orderBy: { ordine: "asc" },
      take: limit,
    });
    for (const a of same) if (!seen.has(a.id)) seen.set(a.id, a);
  }
  return [...seen.values()].slice(0, limit);
}
