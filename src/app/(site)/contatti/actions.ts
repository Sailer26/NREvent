"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { after } from "next/server";
import { notifyNR } from "@/lib/notify";
import { checkSpam } from "@/lib/spam";
import { motivi } from "./motivi";

const schema = z.object({
  nome: z.string().trim().min(1, "Inserisci il tuo nome").max(120),
  email: z.string().trim().max(200).email("Inserisci un indirizzo email valido"),
  telefono: z.string().trim().max(40).optional(),
  motivo: z.enum(motivi).catch("Altro"),
  messaggio: z.string().trim().min(10, "Scrivi almeno 10 caratteri").max(5000),
});

export type ContactState = {
  ok?: boolean;
  firstName?: string;
  errors?: Partial<Record<"nome" | "email" | "messaggio" | "form", string>>;
};

export async function sendContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const parsed = schema.safeParse({
    nome: formData.get("nome"),
    email: formData.get("email"),
    telefono: formData.get("telefono") || undefined,
    motivo: formData.get("motivo"),
    messaggio: formData.get("messaggio"),
  });
  if (!parsed.success) {
    const fe = parsed.error.flatten().fieldErrors;
    return { errors: { nome: fe.nome?.[0], email: fe.email?.[0], messaggio: fe.messaggio?.[0] } };
  }

  // Anti-spam dopo la validazione, così chi sbaglia un campo vede l'errore.
  const spam = await checkSpam(formData, "contatti");
  if (spam === "rate-limit") return { errors: { form: "Troppi invii in poco tempo. Riprova più tardi." } };
  // Per honeypot e invii troppo rapidi fingiamo successo: il bot non impara nulla.
  if (spam) return { ok: true };

  const c = parsed.data;
  await db.contatto.create({ data: { ...c, telefono: c.telefono || null } });
  // Il messaggio è già salvato: l'email parte dopo la risposta, senza far aspettare il visitatore.
  after(() => notifyNR(`Nuovo messaggio: ${c.motivo}`, `${c.nome} <${c.email}> ${c.telefono ?? ""}\n\n${c.messaggio}`, c.email));
  return { ok: true, firstName: c.nome.split(" ")[0] };
}
