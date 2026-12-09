-- AlterTable
ALTER TABLE "Impostazioni" ADD COLUMN     "titolare" TEXT NOT NULL DEFAULT '',
ALTER COLUMN "ivaAttiva" SET DEFAULT false;
