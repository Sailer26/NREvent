import type { Categoria } from "@/generated/prisma/enums";

// Categorie del catalogo: chiave nell'URL (?categoria=...), etichetta e valore nel DB.
export const categories = [
  { key: "audio", label: "Audio", db: "AUDIO" },
  { key: "luci", label: "Luci", db: "LUCI" },
  { key: "video", label: "Video", db: "VIDEO" },
  { key: "strutture", label: "Strutture e arredi", db: "STRUTTURE" },
  { key: "cavi", label: "Cavi e accessori", db: "CAVI" },
] as const satisfies readonly { key: string; label: string; db: Categoria }[];

/** Categorie mostrate nel catalogo pubblico. */
export const publicCategories = categories.filter((c) => c.db !== "CAVI");

export function categoryLabel(db: Categoria): string {
  return categories.find((c) => c.db === db)?.label ?? db;
}

export function categoryKey(db: Categoria): string {
  return categories.find((c) => c.db === db)?.key ?? db.toLowerCase();
}
