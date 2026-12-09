import type { StatoFattura, StatoPreventivo } from "@/generated/prisma/enums";

export type Tone = "blue" | "grey" | "yellow" | "green" | "red";

export const toneClass: Record<Tone, string> = {
  blue: "bg-[#DCE6F2] text-[#1F4A7A]",
  grey: "bg-[#ECE9DF] text-muted",
  yellow: "bg-[#F6EBC7] text-[#6B5210]",
  green: "bg-[#E3EDDF] text-[#2F5D2A]",
  red: "bg-err-bg text-err",
};

export const quoteStatus: Record<StatoPreventivo, { label: string; tone: Tone }> = {
  RICHIESTA: { label: "Richiesta", tone: "blue" },
  BOZZA: { label: "Bozza", tone: "grey" },
  INVIATO: { label: "Inviato", tone: "yellow" },
  ACCETTATO: { label: "Accettato", tone: "green" },
  RIFIUTATO: { label: "Rifiutato", tone: "red" },
};

export type InvoiceView = "BOZZA" | "EMESSA" | "SCADUTA" | "PAGATA";

export const invoiceStatus: Record<InvoiceView, { label: string; tone: Tone }> = {
  BOZZA: { label: "Bozza", tone: "grey" },
  EMESSA: { label: "Emessa", tone: "yellow" },
  SCADUTA: { label: "Scaduta", tone: "red" },
  PAGATA: { label: "Pagata", tone: "green" },
};

/** Una fattura emessa con scadenza passata è "scaduta". */
export function invoiceView(stato: StatoFattura, scadenza: Date | null, today: Date): InvoiceView {
  if (stato === "EMESSA" && scadenza && scadenza < today) return "SCADUTA";
  return stato;
}

/** Oggi a mezzanotte UTC, per confronti con colonne @db.Date. */
export function todayUTC(now = new Date()): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}
