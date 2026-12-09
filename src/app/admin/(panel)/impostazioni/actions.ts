"use server";

import { refresh } from "next/cache";
import { isIBANValid } from "swissqrbill/utils";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/admin/result";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatRate, parseRate } from "@/lib/money";

const s = (max: number) => z.string().trim().max(max);

const companySchema = z
  .object({
    ragioneSociale: s(70).min(1, "Indica il nome commerciale"),
    titolare: s(70),
    via: s(70),
    numero: s(16),
    cap: s(16),
    localita: s(35),
    paese: z.enum(["CH", "LI"]),
    telefono: s(40),
    email: z.union([z.literal(""), z.string().trim().max(200).email("Email non valida")]),
    numeroIva: s(40),
    iban: z
      .string()
      .transform((v) => v.replace(/\s/g, "").toUpperCase())
      .refine((v) => v === "" || (/^(CH|LI)/.test(v) && isIBANValid(v)), "IBAN non valido (per la QR-fattura serve un conto svizzero o del Liechtenstein)"),
    terminiPagamento: z.number().int().min(0, "Termini di pagamento non validi").max(365, "Termini di pagamento non validi"),
  })
  .refine((d) => !d.cap || /^\d{4}$/.test(d.cap), { message: "Il CAP deve avere 4 cifre", path: ["cap"] });

export async function saveCompany(input: z.input<typeof companySchema>): Promise<ActionResult> {
  await requireUser();
  const p = companySchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Dati non validi.");
  await db.impostazioni.upsert({ where: { id: "ditta" }, create: p.data, update: p.data });
  refresh();
  return ok("Dati della ditta salvati: valgono per i prossimi PDF ed email");
}

export async function saveVat(attiva: boolean, aliquota: string): Promise<ActionResult> {
  await requireUser();
  const bp = parseRate(aliquota);
  if (bp === null) return fail("Aliquota non valida (es. 8.1).");
  if (attiva && bp === 0) return fail("Con l'IVA attiva l'aliquota deve essere maggiore di 0.");
  await db.impostazioni.upsert({ where: { id: "ditta" }, create: { ivaAttiva: attiva, ivaBp: bp }, update: { ivaAttiva: attiva, ivaBp: bp } });
  refresh();
  return ok(attiva ? `IVA attiva al ${formatRate(bp)} per bozze e nuovi documenti` : "IVA disattivata per bozze e nuovi documenti");
}
