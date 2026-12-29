"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { StatoPreventivo } from "@/generated/prisma/enums";
import { fail, ok, type ActionResult } from "@/lib/admin/result";
import { quoteConflicts, type Conflict } from "@/lib/admin/quotes";
import { requireUser } from "@/lib/auth/session";
import { firma, sendMail, type MailResult } from "@/lib/mail";
import { quotePdf } from "@/lib/pdf/loaders";
import { currentRate, getSettings } from "@/lib/settings";
import { clientAddress, clientLabel } from "@/lib/clients";
import { parseDay, rentalDays, toDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { kitContents } from "@/lib/kits";
import { storedTotals, totals } from "@/lib/money";
import { nextCode } from "@/lib/numbering";

const EDITABLE: StatoPreventivo[] = ["RICHIESTA", "BOZZA", "INVIATO"];
const LOCKED_MSG = "Preventivo accettato o rifiutato: riportalo in bozza per modificarlo.";

type EditableQuote = { id: string; stato: StatoPreventivo; giorni: number; codice: string };

async function editableQuote(id: string): Promise<{ q: EditableQuote; error?: undefined } | { q?: undefined; error: string }> {
  const q = await db.preventivo.findUnique({ where: { id }, select: { id: true, stato: true, giorni: true, codice: true } });
  if (!q) return { error: "Preventivo non trovato." };
  if (!EDITABLE.includes(q.stato)) return { error: LOCKED_MSG };
  return { q };
}

export async function createQuote(): Promise<ActionResult<{ id: string }>> {
  await requireUser();
  const q = await db.$transaction(async (tx) =>
    tx.preventivo.create({
      data: { codice: await nextCode(tx, "P"), stato: "BOZZA", nome: "", email: "", tipoEvento: "Altro" },
    }),
  );
  refresh();
  return ok(`Creato ${q.codice} in bozza`, { id: q.id });
}

const infoSchema = z.object({
  nome: z.string().trim().max(120),
  azienda: z.string().trim().max(160),
  email: z.union([z.literal(""), z.string().trim().max(200).email("Email non valida")]),
  telefono: z.string().trim().max(40),
  tipoEvento: z.string().trim().min(1, "Indica il tipo di evento").max(120),
  luogo: z.string().trim().max(200),
  persone: z.string().trim().max(40),
  da: z.string(),
  a: z.string(),
  note: z.string().trim().max(5000),
});

export async function updateQuoteInfo(id: string, input: z.input<typeof infoSchema>): Promise<ActionResult> {
  await requireUser();
  const found = await editableQuote(id);
  if (!found.q) return fail(found.error);
  const p = infoSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Dati non validi.");
  const d = p.data;
  const da = d.da ? parseDay(d.da) : null;
  const a = d.a ? parseDay(d.a) : null;
  if ((d.da && !da) || (d.a && !a)) return fail("Date non valide.");
  if (da && a && a < da) return fail("La data di fine precede quella di inizio.");
  const giorni = da ? rentalDays(toDay(da), a ? toDay(a) : null) : 1;
  await db.$transaction([
    db.preventivo.update({
      where: { id },
      data: {
        nome: d.nome,
        azienda: d.azienda || null,
        email: d.email,
        telefono: d.telefono || null,
        tipoEvento: d.tipoEvento,
        luogo: d.luogo || null,
        persone: d.persone || null,
        dataInizio: da,
        dataFine: da ? (a ?? da) : null,
        giorni,
        note: d.note,
      },
    }),
    // Le voci che seguivano la durata del noleggio si aggiornano con le nuove date.
    db.riga.updateMany({ where: { preventivoId: id, giorni: found.q.giorni }, data: { giorni } }),
  ]);
  refresh();
  return ok("Dati del preventivo salvati");
}

const lineSchema = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("articolo"), refId: z.string().min(1) }),
  z.object({ tipo: z.literal("kit"), refId: z.string().min(1) }),
  z.object({ tipo: z.literal("libera"), descrizione: z.string().trim().min(1, "Scrivi la descrizione").max(200), prezzoUnit: z.number().int().min(0).max(100_000_000), forfait: z.boolean().default(false) }),
]);

export async function addLine(id: string, input: z.input<typeof lineSchema>): Promise<ActionResult> {
  await requireUser();
  const found = await editableQuote(id);
  if (!found.q) return fail(found.error);
  const p = lineSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Voce non valida.");
  const last = await db.riga.aggregate({ where: { preventivoId: id }, _max: { ordine: true } });
  const ordine = (last._max.ordine ?? -1) + 1;
  const base = { preventivoId: id, quantita: 1, giorni: found.q.giorni, ordine };
  const l = p.data;
  if (l.tipo === "articolo") {
    const art = await db.articolo.findUnique({ where: { id: l.refId } });
    if (!art) return fail("Articolo non trovato.");
    const existing = await db.riga.findFirst({ where: { preventivoId: id, articoloId: art.id } });
    if (existing) await db.riga.update({ where: { id: existing.id }, data: { quantita: { increment: 1 } } });
    else await db.riga.create({ data: { ...base, articoloId: art.id, descrizione: art.nome, prezzoUnit: art.prezzoGiorno } });
    refresh();
    return ok(`Aggiunto: ${art.nome}`);
  }
  if (l.tipo === "kit") {
    const kit = await db.kit.findUnique({ where: { id: l.refId }, include: { righe: { include: { articolo: true } } } });
    if (!kit) return fail("Kit non trovato.");
    const prezzo = kit.prezzoKit ?? kit.righe.reduce((s, r) => s + r.quantita * r.articolo.prezzoGiorno, 0);
    await db.riga.create({ data: { ...base, kitId: kit.id, descrizione: kit.nome, prezzoUnit: prezzo } });
    refresh();
    return ok(`Aggiunto: ${kit.nome}`);
  }
  await db.riga.create({ data: { ...base, descrizione: l.descrizione, prezzoUnit: l.prezzoUnit, forfait: l.forfait } });
  refresh();
  return ok(`Aggiunta voce: ${l.descrizione}`);
}

/** Sceglie il cliente dall'anagrafica e ne copia i dati nel preventivo (null = scollega, i dati restano). */
export async function setQuoteClient(id: string, clienteId: string | null): Promise<ActionResult> {
  await requireUser();
  const found = await editableQuote(id);
  if (!found.q) return fail(found.error);
  if (!clienteId) {
    await db.preventivo.update({ where: { id }, data: { clienteId: null } });
    refresh();
    return ok("Cliente scollegato dall'anagrafica");
  }
  const c = await db.cliente.findUnique({ where: { id: clienteId } });
  if (!c) return fail("Cliente non trovato.");
  await db.preventivo.update({
    where: { id },
    data: { clienteId: c.id, nome: c.nome || c.azienda, azienda: c.azienda || null, email: c.email, telefono: c.telefono || null },
  });
  refresh();
  return ok(`Cliente: ${clientLabel(c)}`);
}

/** Nuovo ordine delle voci (id di tutte le voci, nell'ordine voluto). */
export async function reorderLines(id: string, ids: string[]): Promise<ActionResult> {
  await requireUser();
  const found = await editableQuote(id);
  if (!found.q) return fail(found.error);
  const righe = await db.riga.findMany({ where: { preventivoId: id }, select: { id: true } });
  const all = new Set(righe.map((r) => r.id));
  if (ids.length !== all.size || new Set(ids).size !== ids.length || !ids.every((x) => all.has(x))) return fail("Le voci sono cambiate: ricarica la pagina.");
  await db.$transaction(ids.map((rid, i) => db.riga.update({ where: { id: rid }, data: { ordine: i } })));
  refresh();
  return ok("");
}

const lineUpdate = z.object({
  quantita: z.number().int().min(1).max(9999).optional(),
  giorni: z.number().int().min(1).max(366).optional(),
  prezzoUnit: z.number().int().min(0).max(100_000_000).optional(),
  descrizione: z.string().trim().min(1).max(200).optional(),
  forfait: z.boolean().optional(),
  scontoBp: z.number().int().min(0).max(10_000).optional(),
});

const discountSchema = z.object({ scontoBp: z.number().int().min(0).max(10_000), scontoFisso: z.number().int().min(0).max(100_000_000) });

export async function setQuoteDiscount(id: string, input: z.input<typeof discountSchema>): Promise<ActionResult> {
  await requireUser();
  const found = await editableQuote(id);
  if (!found.q) return fail(found.error);
  const p = discountSchema.safeParse(input);
  if (!p.success) return fail("Sconto non valido.");
  await db.preventivo.update({ where: { id }, data: p.data });
  refresh();
  return ok(p.data.scontoBp || p.data.scontoFisso ? "Sconto applicato" : "Sconto tolto");
}

export async function updateLine(lineId: string, input: z.input<typeof lineUpdate>): Promise<ActionResult> {
  await requireUser();
  const line = await db.riga.findUnique({ where: { id: lineId }, select: { preventivoId: true } });
  if (!line) return fail("Voce non trovata.");
  const found = await editableQuote(line.preventivoId);
  if (!found.q) return fail(found.error);
  const p = lineUpdate.safeParse(input);
  if (!p.success) return fail("Valore non valido.");
  await db.riga.update({ where: { id: lineId }, data: p.data });
  refresh();
  return ok("");
}

export async function removeLine(lineId: string): Promise<ActionResult> {
  await requireUser();
  const line = await db.riga.findUnique({ where: { id: lineId }, select: { preventivoId: true, descrizione: true } });
  if (!line) return fail("Voce non trovata.");
  const found = await editableQuote(line.preventivoId);
  if (!found.q) return fail(found.error);
  await db.riga.delete({ where: { id: lineId } });
  refresh();
  return ok(`Rimossa: ${line.descrizione}`);
}

export async function setQuoteStatus(
  id: string,
  stato: "BOZZA" | "INVIATO" | "ACCETTATO" | "RIFIUTATO",
  opts: { force?: boolean } = {},
): Promise<ActionResult<{ conflicts: Conflict[] }>> {
  await requireUser();
  const q = await db.preventivo.findUnique({ where: { id }, select: { codice: true, stato: true, nome: true, email: true, dataInizio: true, ivaBp: true, _count: { select: { righe: true, fatture: true } } } });
  if (!q) return fail("Preventivo non trovato.");
  if (q.stato === stato) return ok(`${q.codice} è già ${stato.toLowerCase()}`);
  if (q._count.fatture > 0) return fail(`${q.codice} è già stato fatturato: lo stato non si può più cambiare.`);

  if (stato === "INVIATO") {
    if (!q.nome || !q.email) return fail("Prima di inviare indica nome ed email del cliente.");
    if (q._count.righe === 0) return fail("Il preventivo non ha voci.");
  }
  if (stato === "ACCETTATO") {
    if (!q.dataInizio) return fail("Indica le date dell'evento prima di accettare: servono per impegnare il magazzino.");
    const c = await quoteConflicts(id);
    if (c && c.conflicts.length > 0 && !opts.force) {
      return fail(`Materiale insufficiente per ${c.conflicts.length} articol${c.conflicts.length === 1 ? "o" : "i"}.`, { conflicts: c.conflicts });
    }
  }
  await db.preventivo.update({
    where: { id },
    data: {
      stato,
      inviatoAt: stato === "INVIATO" ? new Date() : undefined,
      // In bozza l'IVA segue le impostazioni; quando il preventivo esce dalla bozza l'aliquota resta fissata.
      ivaBp: stato === "BOZZA" ? null : (q.ivaBp ?? currentRate(await getSettings())),
    },
  });
  if (stato === "INVIATO") {
    const sent = await emailQuote(id, q);
    if (sent.sent) {
      refresh();
      return ok(`${q.codice} inviato via email a ${q.email}`);
    }
    if (sent.reason === "errore") {
      await db.preventivo.update({ where: { id }, data: { stato: q.stato, inviatoAt: null, ivaBp: q.ivaBp } });
      return fail(`Email non partita (${sent.error ?? "errore SMTP"}): il preventivo resta ${q.stato.toLowerCase()}.`);
    }
    refresh();
    return ok(`${q.codice} segnato come inviato. Email non configurata: scarica il PDF e mandalo tu a ${q.email}.`);
  }
  refresh();
  const msg: Record<typeof stato, string> = {
    BOZZA: `${q.codice} riportato in bozza`,
    ACCETTATO: `${q.codice} accettato: il materiale è impegnato nelle date dell'evento`,
    RIFIUTATO: `${q.codice} rifiutato`,
  };
  return ok(msg[stato]);
}

async function emailQuote(id: string, q: { codice: string; nome: string; email: string }): Promise<MailResult> {
  const file = await quotePdf(id);
  if (!file) return { sent: false, reason: "errore", error: "PDF non generato" };
  const ditta = await getSettings();
  return sendMail({
    to: q.email,
    subject: `Preventivo ${q.codice} — ${ditta.ragioneSociale}`,
    text: [
      `Buongiorno ${q.nome.split(" ")[0]},`,
      `in allegato trovi il preventivo ${q.codice}. Il materiale viene riservato quando ci confermi l'offerta: basta rispondere a questa email.`,
      "Per qualsiasi domanda siamo a disposizione.",
      firma(ditta),
    ].join("\n\n"),
    attachments: [{ filename: file.filename, content: file.pdf }],
  });
}

export async function duplicateQuote(id: string): Promise<ActionResult<{ id: string }>> {
  await requireUser();
  const src = await db.preventivo.findUnique({ where: { id }, include: { righe: { orderBy: { ordine: "asc" } } } });
  if (!src) return fail("Preventivo non trovato.");
  const copy = await db.$transaction(async (tx) =>
    tx.preventivo.create({
      data: {
        codice: await nextCode(tx, "P"),
        stato: "BOZZA",
        clienteId: src.clienteId,
        nome: src.nome,
        azienda: src.azienda,
        email: src.email,
        telefono: src.telefono,
        tipoEvento: src.tipoEvento,
        luogo: src.luogo,
        persone: src.persone,
        dataInizio: src.dataInizio,
        dataFine: src.dataFine,
        giorni: src.giorni,
        servizi: src.servizi,
        note: src.note,
        scontoBp: src.scontoBp,
        scontoFisso: src.scontoFisso,
        righe: {
          create: src.righe.map((r) => ({
            articoloId: r.articoloId,
            kitId: r.kitId,
            descrizione: r.descrizione,
            quantita: r.quantita,
            giorni: r.giorni,
            prezzoUnit: r.prezzoUnit,
            forfait: r.forfait,
            scontoBp: r.scontoBp,
            ordine: r.ordine,
          })),
        },
      },
    }),
  );
  refresh();
  return ok(`Creata copia ${copy.codice} da ${src.codice}`, { id: copy.id });
}

export async function deleteQuote(id: string): Promise<ActionResult> {
  await requireUser();
  const q = await db.preventivo.findUnique({ where: { id }, select: { codice: true, stato: true, _count: { select: { fatture: true } } } });
  if (!q) return fail("Preventivo non trovato.");
  if (q.stato === "ACCETTATO" || q._count.fatture > 0) return fail("Un preventivo accettato o fatturato non si può eliminare.");
  await db.preventivo.delete({ where: { id } });
  refresh();
  return ok(`${q.codice} eliminato`);
}

export async function convertToInvoice(id: string): Promise<ActionResult<{ id: string }>> {
  await requireUser();
  const q = await db.preventivo.findUnique({ where: { id }, include: { righe: { orderBy: { ordine: "asc" } }, fatture: { select: { codice: true } } } });
  if (!q) return fail("Preventivo non trovato.");
  if (q.stato !== "ACCETTATO") return fail("Si fattura solo un preventivo accettato.");
  if (q.fatture.length > 0) return fail(`Esiste già la fattura ${q.fatture[0].codice}.`);
  // La bozza di fattura segue l'IVA attuale; viene ricalcolata all'emissione.
  const ivaBp = currentRate(await getSettings());
  const t = totals(q.righe, ivaBp, q);
  // Il contenuto dei kit viene copiato nella fattura, come le righe: se il kit cambia dopo, la fattura resta com'era.
  const kits = await kitContents(q.righe.map((r) => r.kitId));
  // Con un cliente dell'anagrafica la fattura riceve anche l'indirizzo.
  const c = q.clienteId ? await db.cliente.findUnique({ where: { id: q.clienteId } }) : null;
  const f = await db.$transaction(async (tx) =>
    tx.fattura.create({
      data: {
        codice: await nextCode(tx, "F"),
        preventivoId: q.id,
        clienteId: c?.id ?? null,
        cliente: c ? c.azienda || c.nome : q.azienda || q.nome,
        email: c?.email || q.email,
        indirizzo: c ? clientAddress(c) : "",
        righe: q.righe.map((r) => ({
          descrizione: r.descrizione,
          dettagli: (r.kitId && kits.get(r.kitId)) || undefined,
          quantita: r.quantita,
          giorni: r.giorni,
          prezzoUnit: r.prezzoUnit,
          forfait: r.forfait,
          scontoBp: r.scontoBp,
        })),
        scontoBp: q.scontoBp,
        scontoFisso: q.scontoFisso,
        ...storedTotals(t),
        ivaBp,
      },
    }),
  );
  refresh();
  return ok(`Creata ${f.codice} in bozza da ${q.codice}`, { id: f.id });
}

/** Pezzi liberi per le voci del preventivo (per i chip di disponibilità nel dettaglio). */
export async function quoteAvailability(id: string): Promise<Record<string, { richiesti: number; liberi: number }>> {
  await requireUser();
  const c = await quoteConflicts(id);
  if (!c) return {};
  const out: Record<string, { richiesti: number; liberi: number }> = {};
  for (const [artId, need] of c.needs) if (c.liberi.has(artId)) out[artId] = { richiesti: need, liberi: c.liberi.get(artId)! };
  return out;
}
