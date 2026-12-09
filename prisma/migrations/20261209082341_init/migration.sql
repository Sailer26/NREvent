-- CreateTable
CREATE TABLE "Contatto" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telefono" TEXT,
    "motivo" TEXT NOT NULL,
    "messaggio" TEXT NOT NULL,
    "letto" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Contatto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Contatto_createdAt_idx" ON "Contatto"("createdAt");
