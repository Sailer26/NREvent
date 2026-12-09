import "server-only";
import { connection } from "next/server";
import { db } from "@/lib/db";

// Letture del catalogo pubblico. `connection()`: i dati si leggono a ogni richiesta,
// non durante la build (che non ha accesso al database).
export async function getPublicArticles() {
  await connection();
  return db.articolo.findMany({
    where: { pubblico: true },
    orderBy: [{ ordine: "asc" }, { nome: "asc" }],
    select: { id: true, slug: true, nome: true, categoria: true, descrizione: true, immagini: true },
  });
}

export async function getPublicArticle(slug: string) {
  await connection();
  return db.articolo.findFirst({ where: { slug, pubblico: true } });
}

/** Articoli "spesso richiesti insieme": prima quelli nei kit con questo articolo, poi la stessa categoria. */
export async function getRelated(articoloId: string, categoria: string, limit = 3) {
  const kitMates = await db.kitRiga.findMany({
    where: { kit: { righe: { some: { articoloId } } }, articoloId: { not: articoloId }, articolo: { pubblico: true } },
    select: { articolo: { select: { id: true, slug: true, nome: true, categoria: true } } },
  });
  const seen = new Map(kitMates.map((r) => [r.articolo.id, r.articolo]));
  if (seen.size < limit) {
    const same = await db.articolo.findMany({
      where: { pubblico: true, categoria: categoria as never, id: { not: articoloId } },
      select: { id: true, slug: true, nome: true, categoria: true },
      orderBy: { ordine: "asc" },
      take: limit,
    });
    for (const a of same) if (!seen.has(a.id)) seen.set(a.id, a);
  }
  return [...seen.values()].slice(0, limit);
}
