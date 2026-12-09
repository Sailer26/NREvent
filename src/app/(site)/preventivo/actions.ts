"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { formatDay, parseDay, rentalDays, toDay } from "@/lib/dates";
import { after } from "next/server";
import { firma, sendMail } from "@/lib/mail";
import { notifyNR } from "@/lib/notify";
import { getSettings } from "@/lib/settings";
import { nextCode } from "@/lib/numbering";
import { checkSpam } from "@/lib/spam";
import { serviziRichiesti, tipiEvento } from "./options";

export type QuoteErrors = Partial<Record<"nome" | "email" | "da" | "a" | "consenso" | "items" | "form", string>>;
export type QuoteState = { ref?: string; email?: string; errors?: QuoteErrors };

const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);

const schema = z.object({
  tipo: z.enum(tipiEvento).catch("Altro"),
  luogo: opt(200),
  da: z.string(),
  a: z.string().optional(),
  persone: opt(40),
  note: z.string().trim().max(5000).default(""),
  nome: z.string().trim().min(1, "Inserisci nome e cognome").max(120),
  azienda: opt(160),
  email: z.string().trim().max(200).email("Inserisci un indirizzo email valido"),
  telefono: opt(40),
  consenso: z.literal("on", { error: "Il consenso è necessario per inviare la richiesta" }),
  servizi: z.array(z.enum(serviziRichiesti)).max(serviziRichiesti.length),
  items: z
    .array(z.object({ id: z.string().max(40), qty: z.coerce.number().int().min(1).max(999) }))
    .max(100),
});

export async function submitQuote(_prev: QuoteState, formData: FormData): Promise<QuoteState> {
  let items: unknown = [];
  try {
    items = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    items = [];
  }
  const parsed = schema.safeParse({
    tipo: formData.get("tipo"),
    luogo: formData.get("luogo") ?? undefined,
    da: formData.get("da") ?? "",
    a: formData.get("a") || undefined,
    persone: formData.get("persone") ?? undefined,
    note: formData.get("note") ?? "",
    nome: formData.get("nome") ?? "",
    azienda: formData.get("azienda") ?? undefined,
    email: formData.get("email") ?? "",
    telefono: formData.get("telefono") ?? undefined,
    consenso: formData.get("consenso") ?? "",
    servizi: formData.getAll("servizi"),
    items,
  });

  const errors: QuoteErrors = {};
  if (!parsed.success) {
    const fe = parsed.error.flatten().fieldErrors;
    if (fe.nome) errors.nome = fe.nome[0];
    if (fe.email) errors.email = fe.email[0];
    if (fe.consenso) errors.consenso = fe.consenso[0];
    if (fe.items) errors.items = "Elenco articoli non valido. Ricarica la pagina e riprova.";
  }
  const da = parseDay(formData.get("da"));
  const aRaw = formData.get("a");
  const a = aRaw ? parseDay(aRaw) : null;
  if (!da) errors.da = "Indica la data di inizio";
  if (aRaw && !a) errors.a = "Data di fine non valida";
  if (da && a && a < da) errors.a = "La data di fine precede quella di inizio";
  if (parsed.success && parsed.data.items.length === 0 && !parsed.data.note) {
    errors.items = "Aggiungi almeno un articolo oppure descrivi le esigenze nelle note";
  }
  if (!parsed.success || Object.keys(errors).length > 0) return { errors };

  const spam = await checkSpam(formData, "preventivo");
  if (spam === "rate-limit") return { errors: { form: "Troppi invii in poco tempo. Riprova più tardi." } };
  if (spam) return { ref: "RQ", email: parsed.data.email };

  const d = parsed.data;
  const giorni = rentalDays(toDay(da!), a ? toDay(a) : null);
  // Somma eventuali doppioni e tiene solo articoli esistenti; il prezzo è quello di listino di oggi.
  const qtyById = new Map<string, number>();
  for (const it of d.items) qtyById.set(it.id, (qtyById.get(it.id) ?? 0) + it.qty);
  const articoli = await db.articolo.findMany({
    where: { id: { in: [...qtyById.keys()] } },
    select: { id: true, nome: true, prezzoGiorno: true },
  });
  if (articoli.length === 0 && !d.note) {
    return { errors: { items: "Gli articoli selezionati non sono più disponibili nel catalogo. Aggiungine altri o scrivi una nota." } };
  }

  const created = await db.$transaction(async (tx) => {
    const codice = await nextCode(tx, "RQ");
    return tx.preventivo.create({
      data: {
        codice,
        stato: "RICHIESTA",
        nome: d.nome,
        azienda: d.azienda,
        email: d.email,
        telefono: d.telefono,
        tipoEvento: d.tipo,
        luogo: d.luogo,
        persone: d.persone,
        dataInizio: da,
        dataFine: a ?? da,
        giorni,
        servizi: d.servizi,
        note: d.note,
        consensoAt: new Date(),
        righe: {
          create: articoli.map((art, i) => ({
            articoloId: art.id,
            descrizione: art.nome,
            quantita: qtyById.get(art.id)!,
            giorni,
            prezzoUnit: art.prezzoGiorno,
            ordine: i,
          })),
        },
      },
      include: { righe: true },
    });
  });

  const righe = created.righe.map((r) => `- ${r.quantita} × ${r.descrizione}`);
  const quando = a && a.getTime() !== da!.getTime() ? `dal ${formatDay(da)} al ${formatDay(a)}, ${giorni} giorni` : `il ${formatDay(da)}`;
  after(async () => {
    await notifyNR(
      `Nuova richiesta di preventivo ${created.codice}`,
      [
        `${d.nome}${d.azienda ? ` (${d.azienda})` : ""} <${d.email}> ${d.telefono ?? ""}`,
        `${d.tipo} · ${d.luogo ?? "luogo da definire"} · ${quando}`,
        d.servizi.length ? `Servizi: ${d.servizi.join(", ")}` : "",
        ...righe,
        d.note ? `\nNote: ${d.note}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      d.email,
    );
    // Conferma di ricezione al cliente.
    await sendMail({
      to: d.email,
      subject: `Abbiamo ricevuto la tua richiesta ${created.codice}`,
      text: [
        `Buongiorno ${d.nome.split(" ")[0]},`,
        `grazie per la richiesta di preventivo ${created.codice} (${d.tipo.toLowerCase()}, ${quando}). Ti rispondiamo al più presto con un'offerta.`,
        righe.length ? `Materiale richiesto:\n${righe.join("\n")}` : "",
        "Se vuoi aggiungere qualcosa, rispondi pure a questa email.",
        firma(await getSettings()),
      ]
        .filter(Boolean)
        .join("\n\n"),
    });
  });

  return { ref: created.codice, email: d.email };
}
