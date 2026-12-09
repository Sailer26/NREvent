-- AlterTable
ALTER TABLE "Fattura" ADD COLUMN     "ivaBp" INTEGER NOT NULL DEFAULT 810;

-- AlterTable
ALTER TABLE "Preventivo" ADD COLUMN     "ivaBp" INTEGER;

-- CreateTable
CREATE TABLE "Impostazioni" (
    "id" TEXT NOT NULL DEFAULT 'ditta',
    "ragioneSociale" TEXT NOT NULL DEFAULT 'NR Event Solutions',
    "via" TEXT NOT NULL DEFAULT '',
    "numero" TEXT NOT NULL DEFAULT '',
    "cap" TEXT NOT NULL DEFAULT '',
    "localita" TEXT NOT NULL DEFAULT '',
    "paese" TEXT NOT NULL DEFAULT 'CH',
    "telefono" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT 'info@nr-event.ch',
    "numeroIva" TEXT NOT NULL DEFAULT '',
    "iban" TEXT NOT NULL DEFAULT '',
    "terminiPagamento" INTEGER NOT NULL DEFAULT 30,
    "ivaAttiva" BOOLEAN NOT NULL DEFAULT true,
    "ivaBp" INTEGER NOT NULL DEFAULT 810,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Impostazioni_pkey" PRIMARY KEY ("id")
);

-- I preventivi già usciti dalla bozza tengono l'aliquota con cui sono stati calcolati finora (8.1%).
UPDATE "Preventivo" SET "ivaBp" = 810 WHERE "stato" NOT IN ('RICHIESTA', 'BOZZA');
