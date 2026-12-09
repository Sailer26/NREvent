-- CreateEnum
CREATE TYPE "Categoria" AS ENUM ('AUDIO', 'LUCI', 'VIDEO', 'STRUTTURE', 'CAVI');

-- CreateEnum
CREATE TYPE "StatoPreventivo" AS ENUM ('RICHIESTA', 'BOZZA', 'INVIATO', 'ACCETTATO', 'RIFIUTATO');

-- CreateTable
CREATE TABLE "Articolo" (
    "id" TEXT NOT NULL,
    "codice" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" "Categoria" NOT NULL,
    "descrizione" TEXT NOT NULL DEFAULT '',
    "dettaglio" TEXT NOT NULL DEFAULT '',
    "specifiche" JSONB NOT NULL DEFAULT '[]',
    "prezzoGiorno" INTEGER NOT NULL DEFAULT 0,
    "quantitaTotale" INTEGER NOT NULL DEFAULT 0,
    "inRiparazione" INTEGER NOT NULL DEFAULT 0,
    "fuoriSede" INTEGER NOT NULL DEFAULT 0,
    "pubblico" BOOLEAN NOT NULL DEFAULT true,
    "ordine" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Articolo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kit" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descrizione" TEXT NOT NULL DEFAULT '',
    "prezzoKit" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Kit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitRiga" (
    "id" TEXT NOT NULL,
    "kitId" TEXT NOT NULL,
    "articoloId" TEXT NOT NULL,
    "quantita" INTEGER NOT NULL,

    CONSTRAINT "KitRiga_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Preventivo" (
    "id" TEXT NOT NULL,
    "codice" TEXT NOT NULL,
    "stato" "StatoPreventivo" NOT NULL DEFAULT 'RICHIESTA',
    "nome" TEXT NOT NULL,
    "azienda" TEXT,
    "email" TEXT NOT NULL,
    "telefono" TEXT,
    "tipoEvento" TEXT NOT NULL,
    "luogo" TEXT,
    "persone" TEXT,
    "dataInizio" DATE,
    "dataFine" DATE,
    "giorni" INTEGER NOT NULL DEFAULT 1,
    "servizi" TEXT[],
    "note" TEXT NOT NULL DEFAULT '',
    "consensoAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Preventivo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Riga" (
    "id" TEXT NOT NULL,
    "preventivoId" TEXT NOT NULL,
    "articoloId" TEXT,
    "descrizione" TEXT NOT NULL,
    "quantita" INTEGER NOT NULL,
    "giorni" INTEGER NOT NULL DEFAULT 1,
    "prezzoUnit" INTEGER NOT NULL DEFAULT 0,
    "ordine" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Riga_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contatore" (
    "chiave" TEXT NOT NULL,
    "valore" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Contatore_pkey" PRIMARY KEY ("chiave")
);

-- CreateIndex
CREATE UNIQUE INDEX "Articolo_codice_key" ON "Articolo"("codice");

-- CreateIndex
CREATE UNIQUE INDEX "Articolo_slug_key" ON "Articolo"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "KitRiga_kitId_articoloId_key" ON "KitRiga"("kitId", "articoloId");

-- CreateIndex
CREATE UNIQUE INDEX "Preventivo_codice_key" ON "Preventivo"("codice");

-- CreateIndex
CREATE INDEX "Preventivo_stato_idx" ON "Preventivo"("stato");

-- CreateIndex
CREATE INDEX "Preventivo_dataInizio_dataFine_idx" ON "Preventivo"("dataInizio", "dataFine");

-- CreateIndex
CREATE INDEX "Riga_articoloId_idx" ON "Riga"("articoloId");

-- AddForeignKey
ALTER TABLE "KitRiga" ADD CONSTRAINT "KitRiga_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "Kit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitRiga" ADD CONSTRAINT "KitRiga_articoloId_fkey" FOREIGN KEY ("articoloId") REFERENCES "Articolo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Riga" ADD CONSTRAINT "Riga_preventivoId_fkey" FOREIGN KEY ("preventivoId") REFERENCES "Preventivo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Riga" ADD CONSTRAINT "Riga_articoloId_fkey" FOREIGN KEY ("articoloId") REFERENCES "Articolo"("id") ON DELETE SET NULL ON UPDATE CASCADE;
