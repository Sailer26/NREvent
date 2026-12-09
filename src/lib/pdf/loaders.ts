import "server-only";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { renderDocumento, type DocLine } from "./documento";

export type PdfFile = { pdf: Buffer; filename: string; qrMissing?: string };

const periodo = (da: Date | null, a: Date | null) => (da ? (a && a.getTime() !== da.getTime() ? `${formatDay(da)} – ${formatDay(a)}` : formatDay(da)) : "");

export async function quotePdf(id: string): Promise<PdfFile | null> {
  const q = await db.preventivo.findUnique({ where: { id }, include: { righe: { orderBy: { ordine: "asc" } } } });
  if (!q) return null;
  const { pdf } = await renderDocumento({
    tipo: "Preventivo",
    codice: q.codice,
    data: q.inviatoAt ?? q.updatedAt,
    cliente: [q.nome, q.azienda ?? "", q.email],
    evento: [q.tipoEvento, q.luogo, periodo(q.dataInizio, q.dataFine)].filter(Boolean).join(" · "),
    righe: q.righe,
    bozza: q.stato === "RICHIESTA" || q.stato === "BOZZA",
  });
  return { pdf, filename: `${q.codice}.pdf` };
}

export async function invoicePdf(id: string): Promise<PdfFile | null> {
  const f = await db.fattura.findUnique({ where: { id }, include: { preventivo: { select: { codice: true, tipoEvento: true, dataInizio: true, dataFine: true } } } });
  if (!f) return null;
  const p = f.preventivo;
  const { pdf, qrMissing } = await renderDocumento({
    tipo: "Fattura",
    codice: f.codice,
    data: f.emessaIl ?? f.createdAt,
    scadenza: f.scadenza,
    cliente: [f.cliente, ...f.indirizzo.split("\n")],
    evento: p ? [p.tipoEvento, periodo(p.dataInizio, p.dataFine)].filter(Boolean).join(" · ") : undefined,
    riferimento: p ? `Rif. preventivo ${p.codice}` : undefined,
    righe: (Array.isArray(f.righe) ? f.righe : []) as DocLine[],
    bozza: f.stato === "BOZZA",
    qr: { cliente: f.cliente, indirizzo: f.indirizzo },
  });
  return { pdf, filename: `${f.codice}.pdf`, qrMissing };
}
