import "server-only";
import type { Prisma } from "@/generated/prisma/client";

/** Prossimo codice annuale, es. nextCode(tx, "RQ") -> "RQ-2026-001". Va chiamato in una transazione. */
export async function nextCode(tx: Prisma.TransactionClient, prefix: "RQ" | "P" | "F", now = new Date()): Promise<string> {
  const year = now.getFullYear();
  const chiave = `${prefix}-${year}`;
  const c = await tx.contatore.upsert({
    where: { chiave },
    create: { chiave, valore: 1 },
    update: { valore: { increment: 1 } },
  });
  return `${chiave}-${String(c.valore).padStart(3, "0")}`;
}
