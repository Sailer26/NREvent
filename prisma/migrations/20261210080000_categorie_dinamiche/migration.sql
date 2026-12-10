-- Categorie del magazzino gestibili dall'admin: l'enum "Categoria" diventa una tabella.
-- Le 5 categorie di prima vengono create con gli stessi nomi, prefissi e indirizzi, e gli articoli spostati su di esse.

ALTER TYPE "Categoria" RENAME TO "Categoria_old";

-- CreateTable
CREATE TABLE "Categoria" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "prefisso" TEXT NOT NULL,
    "descrizione" TEXT NOT NULL DEFAULT '',
    "pubblica" BOOLEAN NOT NULL DEFAULT true,
    "ordine" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Categoria_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Categoria_slug_key" ON "Categoria"("slug");
CREATE UNIQUE INDEX "Categoria_prefisso_key" ON "Categoria"("prefisso");

INSERT INTO "Categoria" ("id", "nome", "slug", "prefisso", "descrizione", "pubblica", "ordine") VALUES
  ('cat_audio', 'Audio', 'audio', 'AUD', 'Casse, mixer, microfoni e radiomicrofoni.', true, 0),
  ('cat_luci', 'Luci', 'luci', 'LUC', 'Teste mobili, proiettori LED e consolle.', true, 1),
  ('cat_video', 'Video e proiezione', 'video', 'VID', 'Proiettori, schermi e regia video.', true, 2),
  ('cat_strutture', 'Strutture e arredi', 'strutture', 'STR', 'Palchi, tensostrutture, capannoni e arredi.', true, 3),
  ('cat_cavi', 'Cavi e accessori', 'cavi', 'CAV', '', false, 4);

ALTER TABLE "Articolo" ADD COLUMN "categoriaId" TEXT;
UPDATE "Articolo" SET "categoriaId" = 'cat_' || lower("categoria"::text);
ALTER TABLE "Articolo" ALTER COLUMN "categoriaId" SET NOT NULL;
ALTER TABLE "Articolo" DROP COLUMN "categoria";
DROP TYPE "Categoria_old";

-- CreateIndex
CREATE INDEX "Articolo_categoriaId_idx" ON "Articolo"("categoriaId");

-- AddForeignKey
ALTER TABLE "Articolo" ADD CONSTRAINT "Articolo_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
