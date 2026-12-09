import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { formatCHF, lineAmount } from "@/lib/money";
import { site } from "@/lib/site";
import { PrintButton } from "./PrintButton";

export const metadata: Metadata = { title: "Fattura" };

type Line = { descrizione: string; quantita: number; giorni: number; prezzoUnit: number };

async function Invoice({ id }: { id: string }) {
  await requireUser();
  const f = await db.fattura.findUnique({ where: { id }, include: { preventivo: { select: { codice: true, tipoEvento: true, dataInizio: true, dataFine: true } } } });
  if (!f) notFound();
  const lines = (Array.isArray(f.righe) ? f.righe : []) as Line[];
  return (
    <article className="mx-auto flex max-w-[800px] flex-col gap-8 bg-white p-10 text-[13px] leading-relaxed text-ink print:p-0">
      <title>{`${f.codice} — ${f.cliente}`}</title>
      <div className="flex justify-between gap-6 print:hidden">
        <span className="text-muted">{f.stato === "BOZZA" ? "Bozza: non ancora emessa" : "Usa “Salva come PDF” nella finestra di stampa."}</span>
        <PrintButton />
      </div>
      <header className="flex items-start justify-between gap-6">
        <Image src="/logo.png" alt={site.company.ragioneSociale} width={1271} height={382} className="h-14 w-auto" />
        <div className="text-right">
          <div className="font-semibold">{site.company.ragioneSociale}</div>
          {site.address.map((l) => <div key={l}>{l}</div>)}
          <div>{site.email} · {site.phone}</div>
          <div>{site.company.iva}</div>
        </div>
      </header>
      <section className="flex justify-between gap-6">
        <div className="whitespace-pre-line">
          <div className="font-semibold">{f.cliente}</div>
          {f.indirizzo || "[Indirizzo di fatturazione]"}
        </div>
        <div className="text-right">
          <div className="font-display text-2xl font-bold">Fattura {f.codice}</div>
          <div>Data: {f.emessaIl ? formatDay(f.emessaIl) : "—"}</div>
          <div>Scadenza: {f.scadenza ? formatDay(f.scadenza) : "—"}</div>
          {f.preventivo && <div>Rif. preventivo {f.preventivo.codice}</div>}
        </div>
      </section>
      {f.preventivo && (
        <p className="m-0">
          {f.preventivo.tipoEvento}
          {f.preventivo.dataInizio && ` · ${formatDay(f.preventivo.dataInizio)}${f.preventivo.dataFine && f.preventivo.dataFine.getTime() !== f.preventivo.dataInizio.getTime() ? ` – ${formatDay(f.preventivo.dataFine)}` : ""}`}
        </p>
      )}
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b-2 border-ink text-left">
            <th className="py-2 font-semibold">Descrizione</th>
            <th className="py-2 text-right font-semibold">Qtà</th>
            <th className="py-2 text-right font-semibold">Giorni</th>
            <th className="py-2 text-right font-semibold">CHF/giorno</th>
            <th className="py-2 text-right font-semibold">Importo CHF</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i} className="border-b border-line">
              <td className="py-2">{l.descrizione}</td>
              <td className="py-2 text-right">{l.quantita}</td>
              <td className="py-2 text-right">{l.giorni}</td>
              <td className="py-2 text-right">{formatCHF(l.prezzoUnit, false)}</td>
              <td className="py-2 text-right">{formatCHF(lineAmount(l), false)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="ml-auto flex w-full max-w-[300px] flex-col gap-1">
        <div className="flex justify-between"><span>Imponibile</span><span>{formatCHF(f.imponibile)}</span></div>
        <div className="flex justify-between"><span>IVA 8.1%</span><span>{formatCHF(f.iva)}</span></div>
        {f.arrotondamento > 0 && <div className="flex justify-between"><span>Arrotondamento</span><span>{formatCHF(f.arrotondamento)}</span></div>}
        <div className="flex justify-between border-t-2 border-ink pt-1 text-base font-bold"><span>Totale</span><span>{formatCHF(f.totale)}</span></div>
      </div>
      <p className="m-0">Pagamento entro {site.company.terminiPagamento} giorni su IBAN {site.company.iban}, indicando il numero {f.codice}.</p>
      <div className="flex h-24 items-center justify-center border border-dashed border-line-strong text-xs tracking-[0.14em] text-muted uppercase">[QR-fattura]</div>
    </article>
  );
}

export default function StampaFattura({ params }: PageProps<"/admin/stampa/fattura/[id]">) {
  return (
    <main className="min-h-screen bg-paper py-8 print:bg-white print:py-0">
      <Suspense fallback={<p className="p-8 text-sm">Caricamento…</p>}>{params.then(({ id }) => <Invoice id={id} />)}</Suspense>
    </main>
  );
}
