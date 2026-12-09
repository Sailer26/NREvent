-- CreateEnum
CREATE TYPE "StatoFattura" AS ENUM ('BOZZA', 'EMESSA', 'PAGATA');

-- CreateEnum
CREATE TYPE "TipoMovimento" AS ENUM ('USCITA', 'RIENTRO', 'CARICO', 'SCARICO', 'RIPARAZIONE', 'RIPARATO', 'MODIFICA');

-- DropForeignKey
ALTER TABLE "KitRiga" DROP CONSTRAINT "KitRiga_articoloId_fkey";

-- AlterTable
ALTER TABLE "Articolo" ADD COLUMN     "posizione" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Preventivo" ADD COLUMN     "inviatoAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Riga" ADD COLUMN     "kitId" TEXT;

-- CreateTable
CREATE TABLE "Fattura" (
    "id" TEXT NOT NULL,
    "codice" TEXT NOT NULL,
    "stato" "StatoFattura" NOT NULL DEFAULT 'BOZZA',
    "preventivoId" TEXT,
    "cliente" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "righe" JSONB NOT NULL DEFAULT '[]',
    "imponibile" INTEGER NOT NULL,
    "iva" INTEGER NOT NULL,
    "arrotondamento" INTEGER NOT NULL DEFAULT 0,
    "totale" INTEGER NOT NULL,
    "emessaIl" DATE,
    "scadenza" DATE,
    "pagataIl" DATE,
    "ultimoSollecito" TIMESTAMP(3),
    "solleciti" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Fattura_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Movimento" (
    "id" TEXT NOT NULL,
    "articoloId" TEXT NOT NULL,
    "tipo" "TipoMovimento" NOT NULL,
    "quantita" INTEGER NOT NULL DEFAULT 1,
    "nota" TEXT NOT NULL DEFAULT '',
    "utente" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Movimento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Utente" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "attivo" BOOLEAN NOT NULL DEFAULT true,
    "ultimoAccesso" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Utente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sessione" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "utenteId" TEXT NOT NULL,
    "scade" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sessione_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromemoriaFatto" (
    "chiave" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromemoriaFatto_pkey" PRIMARY KEY ("chiave")
);

-- CreateIndex
CREATE UNIQUE INDEX "Fattura_codice_key" ON "Fattura"("codice");

-- CreateIndex
CREATE INDEX "Fattura_stato_idx" ON "Fattura"("stato");

-- CreateIndex
CREATE INDEX "Movimento_articoloId_createdAt_idx" ON "Movimento"("articoloId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Utente_email_key" ON "Utente"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Sessione_tokenHash_key" ON "Sessione"("tokenHash");

-- CreateIndex
CREATE INDEX "Sessione_utenteId_idx" ON "Sessione"("utenteId");

-- CreateIndex
CREATE INDEX "Riga_kitId_idx" ON "Riga"("kitId");

-- AddForeignKey
ALTER TABLE "KitRiga" ADD CONSTRAINT "KitRiga_articoloId_fkey" FOREIGN KEY ("articoloId") REFERENCES "Articolo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Riga" ADD CONSTRAINT "Riga_kitId_fkey" FOREIGN KEY ("kitId") REFERENCES "Kit"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Fattura" ADD CONSTRAINT "Fattura_preventivoId_fkey" FOREIGN KEY ("preventivoId") REFERENCES "Preventivo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movimento" ADD CONSTRAINT "Movimento_articoloId_fkey" FOREIGN KEY ("articoloId") REFERENCES "Articolo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sessione" ADD CONSTRAINT "Sessione_utenteId_fkey" FOREIGN KEY ("utenteId") REFERENCES "Utente"("id") ON DELETE CASCADE ON UPDATE CASCADE;
