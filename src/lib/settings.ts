import "server-only";
import type { Impostazioni } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { IvaBp } from "@/lib/money";

export type Ditta = Omit<Impostazioni, "id" | "updatedAt">;

/** Dati della ditta e IVA (Admin → Impostazioni). La riga viene creata con i valori predefiniti al primo uso. */
export async function getSettings(): Promise<Ditta> {
  const s = (await db.impostazioni.findUnique({ where: { id: "ditta" } })) ?? (await db.impostazioni.upsert({ where: { id: "ditta" }, create: {}, update: {} }));
  return {
    ragioneSociale: s.ragioneSociale,
    titolare: s.titolare,
    via: s.via,
    numero: s.numero,
    cap: s.cap,
    localita: s.localita,
    paese: s.paese,
    telefono: s.telefono,
    email: s.email,
    numeroIva: s.numeroIva,
    iban: s.iban,
    terminiPagamento: s.terminiPagamento,
    ivaAttiva: s.ivaAttiva,
    ivaBp: s.ivaBp,
  };
}

/** Aliquota da applicare ora ai nuovi documenti: 0 se l'IVA è disattivata. */
export const currentRate = (s: Pick<Ditta, "ivaAttiva" | "ivaBp">): IvaBp => (s.ivaAttiva ? s.ivaBp : 0);
