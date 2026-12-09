import type { Metadata } from "next";
import { invoiceView, todayUTC } from "@/lib/admin/status";
import { requireUser } from "@/lib/auth/session";
import { toDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { qrBillData } from "@/lib/qrbill";
import { site } from "@/lib/site";
import { InvoicesView, type InvoiceDTO } from "./InvoicesView";

export const metadata: Metadata = { title: "Fatture" };

export default async function FatturePage({ searchParams }: PageProps<"/admin/fatture">) {
  await requireUser();
  const sp = await searchParams;
  const today = todayUTC();
  const [fatture, daFatturare] = await Promise.all([
    db.fattura.findMany({ orderBy: { createdAt: "desc" }, include: { preventivo: { select: { codice: true } } } }),
    db.preventivo.findMany({
      where: { stato: "ACCETTATO", fatture: { none: {} } },
      orderBy: { dataInizio: "asc" },
      select: { id: true, codice: true, nome: true, azienda: true, tipoEvento: true },
    }),
  ]);
  const data: InvoiceDTO[] = fatture.map((f) => ({
    id: f.id,
    codice: f.codice,
    view: invoiceView(f.stato, f.scadenza, today),
    cliente: f.cliente,
    email: f.email,
    indirizzo: f.indirizzo,
    preventivo: f.preventivo?.codice ?? null,
    emessaIl: f.emessaIl ? toDay(f.emessaIl) : "",
    scadenza: f.scadenza ? toDay(f.scadenza) : "",
    pagataIl: f.pagataIl ? toDay(f.pagataIl) : "",
    solleciti: f.solleciti,
    imponibile: f.imponibile,
    iva: f.iva,
    arrotondamento: f.arrotondamento,
    totale: f.totale,
  }));
  const qr = qrBillData(site.company, { codice: "F-0", cliente: "", indirizzo: "", totale: 0 });
  return (
    <InvoicesView
      qrMissing={"error" in qr ? qr.error : undefined}
      invoices={data}
      initialId={typeof sp.id === "string" ? sp.id : undefined}
      daFatturare={daFatturare.map((q) => ({ id: q.id, label: `${q.codice} · ${q.azienda || q.nome} · ${q.tipoEvento}` }))}
    />
  );
}
