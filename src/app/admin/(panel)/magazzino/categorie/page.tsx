import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { CategoriesView } from "./CategoriesView";

export const metadata: Metadata = { title: "Categorie del magazzino" };

export default async function CategoriePage() {
  await requireUser();
  const cats = await db.categoria.findMany({
    orderBy: [{ ordine: "asc" }, { nome: "asc" }],
    include: { _count: { select: { articoli: true } } },
  });
  return (
    <CategoriesView
      categories={cats.map((c) => ({ id: c.id, nome: c.nome, slug: c.slug, prefisso: c.prefisso, descrizione: c.descrizione, pubblica: c.pubblica, articoli: c._count.articoli }))}
    />
  );
}
