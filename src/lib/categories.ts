import "server-only";
import { connection } from "next/server";
import { db } from "@/lib/db";

// Categorie del magazzino (tabella Categoria, gestite da Admin → Magazzino → Categorie).

export type Cat = { id: string; nome: string; slug: string; prefisso: string; descrizione: string; pubblica: boolean; ordine: number };

const select = { id: true, nome: true, slug: true, prefisso: true, descrizione: true, pubblica: true, ordine: true } as const;
const orderBy = [{ ordine: "asc" as const }, { nome: "asc" as const }];

export async function getCategories(): Promise<Cat[]> {
  await connection();
  return db.categoria.findMany({ select, orderBy });
}

/** Categorie mostrate nel catalogo pubblico e in home. */
export async function getPublicCategories(): Promise<Cat[]> {
  await connection();
  return db.categoria.findMany({ where: { pubblica: true }, select, orderBy });
}
