"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/admin/result";
import { todayUTC } from "@/lib/admin/status";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { convertToInvoice } from "../preventivi/actions";

const DAY_MS = 86_400_000;

export async function createInvoiceFromQuote(preventivoId: string): Promise<ActionResult<{ id: string }>> {
  return convertToInvoice(preventivoId);
}

export async function updateInvoiceInfo(id: string, input: { cliente: string; email: string; indirizzo: string }): Promise<ActionResult> {
  await requireUser();
  const p = z
    .object({
      cliente: z.string().trim().min(1, "Indica il cliente").max(160),
      email: z.union([z.literal(""), z.string().trim().max(200).email("Email non valida")]),
      indirizzo: z.string().trim().max(500),
    })
    .safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Dati non validi.");
  const f = await db.fattura.findUnique({ where: { id }, select: { stato: true } });
  if (!f) return fail("Fattura non trovata.");
  if (f.stato !== "BOZZA") return fail("Una fattura emessa non si modifica.");
  await db.fattura.update({ where: { id }, data: p.data });
  refresh();
  return ok("Dati della fattura salvati");
}

export async function emitInvoice(id: string): Promise<ActionResult> {
  await requireUser();
  const f = await db.fattura.findUnique({ where: { id }, select: { codice: true, stato: true, cliente: true, indirizzo: true } });
  if (!f) return fail("Fattura non trovata.");
  if (f.stato !== "BOZZA") return fail(`${f.codice} è già emessa.`);
  if (!f.indirizzo) return fail("Prima di emettere indica l'indirizzo di fatturazione.");
  const oggi = todayUTC();
  await db.fattura.update({
    where: { id },
    data: { stato: "EMESSA", emessaIl: oggi, scadenza: new Date(oggi.getTime() + site.company.terminiPagamento * DAY_MS) },
  });
  refresh();
  return ok(`${f.codice} emessa`);
}

export async function markPaid(id: string): Promise<ActionResult> {
  await requireUser();
  const f = await db.fattura.findUnique({ where: { id }, select: { codice: true, stato: true } });
  if (!f) return fail("Fattura non trovata.");
  if (f.stato === "PAGATA") return fail("Fattura già pagata.");
  if (f.stato === "BOZZA") return fail("Emetti prima la fattura.");
  await db.fattura.update({ where: { id }, data: { stato: "PAGATA", pagataIl: todayUTC() } });
  refresh();
  return ok(`Pagamento registrato per ${f.codice}`);
}

export async function sendReminder(id: string): Promise<ActionResult> {
  await requireUser();
  const f = await db.fattura.findUnique({ where: { id }, select: { codice: true, stato: true, cliente: true } });
  if (!f) return fail("Fattura non trovata.");
  if (f.stato === "PAGATA") return fail("Fattura già pagata.");
  if (f.stato === "BOZZA") return fail("Emetti prima la fattura.");
  await db.fattura.update({ where: { id }, data: { solleciti: { increment: 1 }, ultimoSollecito: new Date() } });
  refresh();
  return ok(`Sollecito registrato per ${f.cliente} (l'invio email arriverà con la configurazione email)`);
}

export async function deleteDraftInvoice(id: string): Promise<ActionResult> {
  await requireUser();
  const f = await db.fattura.findUnique({ where: { id }, select: { codice: true, stato: true } });
  if (!f) return fail("Fattura non trovata.");
  if (f.stato !== "BOZZA") return fail("Si eliminano solo le bozze.");
  await db.fattura.delete({ where: { id } });
  refresh();
  return ok(`${f.codice} eliminata`);
}
