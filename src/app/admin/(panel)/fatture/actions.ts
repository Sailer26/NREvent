"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/admin/result";
import { todayUTC } from "@/lib/admin/status";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDay } from "@/lib/dates";
import { firma, sendMail, type MailResult } from "@/lib/mail";
import { formatCHF, totals, type LineInput } from "@/lib/money";
import { invoicePdf } from "@/lib/pdf/loaders";
import { currentRate, getSettings } from "@/lib/settings";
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

async function emailInvoice(id: string, testo: (f: { codice: string; totale: number; scadenza: Date | null; qr: boolean }) => { subject: string; text: string[] }): Promise<MailResult | null> {
  const f = await db.fattura.findUnique({ where: { id }, select: { codice: true, email: true, totale: true, scadenza: true } });
  if (!f?.email) return null;
  const file = await invoicePdf(id);
  if (!file) return { sent: false, reason: "errore", error: "PDF non generato" };
  const t = testo({ ...f, qr: !file.qrMissing });
  return sendMail({ to: f.email, subject: t.subject, text: [...t.text, firma(await getSettings())].join("\n\n"), attachments: [{ filename: file.filename, content: file.pdf }] });
}

const esito = (r: MailResult | null, email: string) =>
  r === null ? " (nessuna email del cliente: invia tu il PDF)" : r.sent ? ` e inviata a ${email}` : r.reason === "non-configurato" ? " (email non configurata: invia tu il PDF)" : ` ma l'email non è partita: ${r.error ?? "errore SMTP"}`;

export async function emitInvoice(id: string): Promise<ActionResult> {
  await requireUser();
  const f = await db.fattura.findUnique({ where: { id }, select: { codice: true, stato: true, cliente: true, indirizzo: true, email: true, righe: true } });
  if (!f) return fail("Fattura non trovata.");
  if (f.stato !== "BOZZA") return fail(`${f.codice} è già emessa.`);
  if (!f.indirizzo) return fail("Prima di emettere indica l'indirizzo di fatturazione.");
  const oggi = todayUTC();
  const ditta = await getSettings();
  // All'emissione l'IVA viene fissata con l'impostazione attuale.
  const ivaBp = currentRate(ditta);
  const t = totals((Array.isArray(f.righe) ? f.righe : []) as LineInput[], ivaBp);
  await db.fattura.update({
    where: { id },
    data: { stato: "EMESSA", emessaIl: oggi, scadenza: new Date(oggi.getTime() + ditta.terminiPagamento * DAY_MS), ivaBp, ...t },
  });
  const r = await emailInvoice(id, (x) => ({
    subject: `Fattura ${x.codice} — ${ditta.ragioneSociale}`,
    text: [
      "Buongiorno,",
      `in allegato la fattura ${x.codice} di ${formatCHF(x.totale)}, con scadenza il ${formatDay(x.scadenza)}.${x.qr ? " Per il pagamento puoi usare la sezione QR in fondo al documento." : ""}`,
      "Grazie per la collaborazione.",
    ],
  }));
  refresh();
  const msg = `${f.codice} emessa${esito(r, f.email)}`;
  return r && !r.sent && r.reason === "errore" ? fail(msg) : ok(msg);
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
  const f = await db.fattura.findUnique({ where: { id }, select: { codice: true, stato: true, cliente: true, email: true, solleciti: true } });
  if (!f) return fail("Fattura non trovata.");
  if (f.stato === "PAGATA") return fail("Fattura già pagata.");
  if (f.stato === "BOZZA") return fail("Emetti prima la fattura.");
  const r = await emailInvoice(id, (x) => ({
    subject: `${f.solleciti > 0 ? `${f.solleciti + 1}° sollecito` : "Promemoria di pagamento"}: fattura ${x.codice}`,
    text: [
      "Buongiorno,",
      `dai nostri conti la fattura ${x.codice} di ${formatCHF(x.totale)}, ${x.scadenza && x.scadenza < todayUTC() ? "scaduta" : "con scadenza"} il ${formatDay(x.scadenza)}, risulta ancora aperta. Te la rimandiamo in allegato.`,
      "Se hai già pagato, considera questo messaggio come non ricevuto. Grazie.",
    ],
  }));
  if (r && !r.sent && r.reason === "errore") return fail(`Sollecito non inviato: ${r.error ?? "errore SMTP"}`);
  await db.fattura.update({ where: { id }, data: { solleciti: { increment: 1 }, ultimoSollecito: new Date() } });
  refresh();
  return ok(`Sollecito registrato per ${f.cliente}${esito(r, f.email).replace(/^ e inviata/, ": inviato")}`);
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
