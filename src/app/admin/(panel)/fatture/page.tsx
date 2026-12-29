import type { Metadata } from "next";
import { invoiceView, todayUTC } from "@/lib/admin/status";
import { requireUser } from "@/lib/auth/session";
import { toDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { totals } from "@/lib/money";
import type { DocLine } from "@/lib/pdf/documento";
import { qrBillData } from "@/lib/qrbill";
import { currentRate, getSettings } from "@/lib/settings";
import { InvoicesView, type InvoiceDTO } from "./InvoicesView";

export const metadata: Metadata = { title: "Fatture" };

export default async function FatturePage({ searchParams }: PageProps<"/admin/fatture">) {
  await requireUser();
  const sp = await searchParams;
  const today = todayUTC();
  const [fatture, daFatturare, ditta, clienti] = await Promise.all([
    db.fattura.findMany({ orderBy: { createdAt: "desc" }, include: { preventivo: { select: { codice: true } } } }),
    db.preventivo.findMany({
      where: { stato: "ACCETTATO", fatture: { none: {} } },
      orderBy: { dataInizio: "asc" },
      select: { id: true, codice: true, nome: true, azienda: true, tipoEvento: true },
    }),
    getSettings(),
    db.cliente.findMany({ omit: { createdAt: true, updatedAt: true } }),
  ]);
  const rate = currentRate(ditta);
  const data: InvoiceDTO[] = fatture.map((f) => {
    // Le bozze mostrano gli importi con l'IVA attuale; le fatture emesse con l'aliquota fissata all'emissione.
    const draft = f.stato === "BOZZA";
    const righe = (Array.isArray(f.righe) ? f.righe : []) as DocLine[];
    const ivaBp = draft ? rate : f.ivaBp;
    const t = totals(righe, ivaBp, f);
    return {
    id: f.id,
    codice: f.codice,
    view: invoiceView(f.stato, f.scadenza, today),
    clienteId: f.clienteId,
    cliente: f.cliente,
    email: f.email,
    indirizzo: f.indirizzo,
    preventivo: f.preventivo?.codice ?? null,
    emessaIl: f.emessaIl ? toDay(f.emessaIl) : "",
    scadenza: f.scadenza ? toDay(f.scadenza) : "",
    pagataIl: f.pagataIl ? toDay(f.pagataIl) : "",
    solleciti: f.solleciti,
    righe: righe.map((r) => ({ descrizione: r.descrizione, quantita: r.quantita, giorni: r.giorni, prezzoUnit: r.prezzoUnit, forfait: !!r.forfait, scontoBp: r.scontoBp ?? 0 })),
    scontoBp: f.scontoBp,
    scontoFisso: f.scontoFisso,
    totals: t,
    // Le emesse mostrano l'importo registrato (quello inviato al cliente).
    totale: draft ? t.totale : f.totale,
    ivaBp,
  };
  });
  const qr = qrBillData(ditta, { codice: "F-0", cliente: "", indirizzo: "", totale: 0 });
  return (
    <InvoicesView
      qrMissing={"error" in qr ? qr.error : undefined}
      invoices={data}
      clienti={clienti}
      initialId={typeof sp.id === "string" ? sp.id : undefined}
      daFatturare={daFatturare.map((q) => ({ id: q.id, label: `${q.codice} · ${q.azienda || q.nome} · ${q.tipoEvento}` }))}
    />
  );
}
