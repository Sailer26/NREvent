"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/admin/result";
import { todayUTC } from "@/lib/admin/status";
import { requireUser } from "@/lib/auth/session";
import { clientAddress, clientLabel } from "@/lib/clients";
import { db } from "@/lib/db";
import { formatDay } from "@/lib/dates";
import { firma, sendMail, type MailResult } from "@/lib/mail";
import { formatCHF, storedTotals, totals } from "@/lib/money";
import type { DocLine } from "@/lib/pdf/documento";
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

/** Sceglie il cliente dall'anagrafica e ne copia nome, email e indirizzo nella bozza (null = scollega). */
export async function setInvoiceClient(id: string, clienteId: string | null): Promise<ActionResult> {
  await requireUser();
  const f = await db.fattura.findUnique({ where: { id }, select: { stato: true } });
  if (!f) return fail("Fattura non trovata.");
  if (f.stato !== "BOZZA") return fail("Una fattura emessa non si modifica.");
  if (!clienteId) {
    await db.fattura.update({ where: { id }, data: { clienteId: null } });
    refresh();
    return ok("Cliente scollegato dall'anagrafica");
  }
  const c = await db.cliente.findUnique({ where: { id: clienteId } });
  if (!c) return fail("Cliente non trovato.");
  await db.fattura.update({ where: { id }, data: { clienteId: c.id, cliente: c.azienda || c.nome, email: c.email, indirizzo: clientAddress(c) } });
  refresh();
  return ok(`Cliente: ${clientLabel(c)}${c.via && c.localita ? "" : " (indirizzo incompleto in anagrafica)"}`);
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
  const f = await db.fattura.findUnique({ where: { id }, select: { codice: true, stato: true, cliente: true, indirizzo: true, email: true, righe: true, scontoBp: true, scontoFisso: true } });
  if (!f) return fail("Fattura non trovata.");
  if (f.stato !== "BOZZA") return fail(`${f.codice} è già emessa.`);
  if (!f.indirizzo) return fail("Prima di emettere indica l'indirizzo di fatturazione.");
  const oggi = todayUTC();
  const ditta = await getSettings();
  // All'emissione l'IVA viene fissata con l'impostazione attuale.
  const ivaBp = currentRate(ditta);
  const t = totals(invoiceLines(f.righe), ivaBp, f);
  await db.fattura.update({
    where: { id },
    data: { stato: "EMESSA", emessaIl: oggi, scadenza: new Date(oggi.getTime() + ditta.terminiPagamento * DAY_MS), ivaBp, ...storedTotals(t) },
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

// --- Voci e sconto delle fatture in bozza (le voci sono una copia JSON, modificabile finché la fattura è in bozza) ---

const invoiceLines = (j: unknown): DocLine[] => (Array.isArray(j) ? (j as DocLine[]) : []);

async function draftInvoice(id: string) {
  const f = await db.fattura.findUnique({ where: { id }, select: { stato: true, righe: true, scontoBp: true, scontoFisso: true } });
  if (!f) return { error: "Fattura non trovata." } as const;
  if (f.stato !== "BOZZA") return { error: "Una fattura emessa non si modifica." } as const;
  return { f, righe: invoiceLines(f.righe) } as const;
}

/** Salva voci e sconto e riallinea gli importi della bozza (IVA attuale). */
async function saveDraft(id: string, righe: DocLine[], sconto: { scontoBp: number; scontoFisso: number }) {
  const t = totals(righe, currentRate(await getSettings()), sconto);
  await db.fattura.update({
    where: { id },
    data: { righe, scontoBp: sconto.scontoBp, scontoFisso: sconto.scontoFisso, ...storedTotals(t) },
  });
  refresh();
}

const invoiceLinePatch = z.object({
  quantita: z.number().int().min(1).max(9999).optional(),
  giorni: z.number().int().min(1).max(366).optional(),
  prezzoUnit: z.number().int().min(0).max(100_000_000).optional(),
  forfait: z.boolean().optional(),
  scontoBp: z.number().int().min(0).max(10_000).optional(),
});

export async function updateInvoiceLine(id: string, index: number, input: z.input<typeof invoiceLinePatch>): Promise<ActionResult> {
  await requireUser();
  const d = await draftInvoice(id);
  if ("error" in d) return fail(d.error!);
  const p = invoiceLinePatch.safeParse(input);
  if (!p.success || !d.righe[index]) return fail("Valore non valido.");
  const righe = d.righe.map((r, i) => (i === index ? { ...r, ...p.data } : r));
  await saveDraft(id, righe, d.f);
  return ok("");
}

export async function removeInvoiceLine(id: string, index: number): Promise<ActionResult> {
  await requireUser();
  const d = await draftInvoice(id);
  if ("error" in d) return fail(d.error!);
  const r = d.righe[index];
  if (!r) return fail("Voce non trovata.");
  await saveDraft(id, d.righe.filter((_, i) => i !== index), d.f);
  return ok(`Rimossa: ${r.descrizione}`);
}

const invoiceLineNew = z.object({
  descrizione: z.string().trim().min(1, "Scrivi la descrizione").max(200),
  prezzoUnit: z.number().int().min(0).max(100_000_000),
  forfait: z.boolean(),
});

export async function addInvoiceLine(id: string, input: z.input<typeof invoiceLineNew>): Promise<ActionResult> {
  await requireUser();
  const d = await draftInvoice(id);
  if ("error" in d) return fail(d.error!);
  const p = invoiceLineNew.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Voce non valida.");
  // Giorni come le altre voci della fattura (la durata del noleggio), altrimenti 1.
  const giorni = d.righe.find((r) => !r.forfait)?.giorni ?? 1;
  await saveDraft(id, [...d.righe, { ...p.data, quantita: 1, giorni, scontoBp: 0 }], d.f);
  return ok(`Aggiunta voce: ${p.data.descrizione}`);
}

/** Nuovo ordine delle voci: `order` elenca le posizioni attuali nell'ordine voluto. */
export async function reorderInvoiceLines(id: string, order: number[]): Promise<ActionResult> {
  await requireUser();
  const d = await draftInvoice(id);
  if ("error" in d) return fail(d.error!);
  const n = d.righe.length;
  if (order.length !== n || new Set(order).size !== n || !order.every((i) => Number.isInteger(i) && i >= 0 && i < n)) return fail("Le voci sono cambiate: ricarica la pagina.");
  await saveDraft(id, order.map((i) => d.righe[i]), d.f);
  return ok("");
}

const invoiceDiscount = z.object({ scontoBp: z.number().int().min(0).max(10_000), scontoFisso: z.number().int().min(0).max(100_000_000) });

export async function setInvoiceDiscount(id: string, input: z.input<typeof invoiceDiscount>): Promise<ActionResult> {
  await requireUser();
  const d = await draftInvoice(id);
  if ("error" in d) return fail(d.error!);
  const p = invoiceDiscount.safeParse(input);
  if (!p.success) return fail("Sconto non valido.");
  await saveDraft(id, d.righe, p.data);
  return ok(p.data.scontoBp || p.data.scontoFisso ? "Sconto applicato" : "Sconto tolto");
}
