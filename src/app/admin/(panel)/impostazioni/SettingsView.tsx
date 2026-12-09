"use client";

import { useState } from "react";
import { Chip, PageHeader, ToastProvider, useRun } from "@/components/admin/ui";
import { formatRate } from "@/lib/money";
import { saveCompany, saveVat } from "./actions";

type Ditta = {
  ragioneSociale: string;
  titolare: string;
  via: string;
  numero: string;
  cap: string;
  localita: string;
  paese: string;
  telefono: string;
  email: string;
  numeroIva: string;
  iban: string;
  terminiPagamento: number;
  ivaAttiva: boolean;
  ivaBp: number;
};
type Props = { ditta: Ditta; qr: { ok: boolean; text: string }; bozze: { preventivi: number; fatture: number } };

export function SettingsView(props: Props) {
  return (
    <ToastProvider>
      <Settings {...props} />
    </ToastProvider>
  );
}

function Field({ id, label, value, onChange, className = "flex-[1_1_220px]", ...rest }: { id: string; label: string; value: string; onChange: (v: string) => void; className?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} className="field h-11 text-sm" {...rest} />
    </div>
  );
}

function Settings({ ditta, qr, bozze }: Props) {
  const { run, pending } = useRun();
  const [v, setV] = useState({ ...ditta, terminiPagamento: String(ditta.terminiPagamento) });
  const [iva, setIva] = useState({ attiva: ditta.ivaAttiva, aliquota: formatRate(ditta.ivaBp).replace("%", "") });
  const set = (k: keyof typeof v) => (val: string) => setV({ ...v, [k]: val });
  const ivaChanged = iva.attiva !== ditta.ivaAttiva || iva.aliquota.replace(",", ".") !== formatRate(ditta.ivaBp).replace("%", "");

  return (
    <>
      <PageHeader title="Impostazioni" subtitle="Dati della ditta su PDF, email e QR-fattura; IVA" />

      <div className="flex flex-wrap items-start gap-6">
        <form
          className="panel flex min-w-0 flex-[3_1_480px] flex-col gap-4 p-5 md:p-7"
          aria-labelledby="h-ditta"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => saveCompany({ ...v, paese: v.paese as "CH" | "LI", terminiPagamento: Number(v.terminiPagamento) }));
          }}
        >
          <h2 id="h-ditta" className="m-0 font-display text-lg font-bold">Dati della ditta</h2>
          <div className="flex flex-wrap gap-3">
            <Field id="rs" label="Nome commerciale" value={v.ragioneSociale} onChange={set("ragioneSociale")} required />
            <Field id="tit" label="Intestatario del conto (nome e cognome)" value={v.titolare} onChange={set("titolare")} autoComplete="name" />
            <p className="m-0 flex-[1_1_100%] text-xs text-muted">L&apos;intestatario compare su PDF («di …») e come beneficiario nella QR-fattura: deve corrispondere al titolare dell&apos;IBAN, anche se è un conto privato. L&apos;indirizzo qui sotto è quello dell&apos;intestatario.</p>
            <Field id="via" label="Via" value={v.via} onChange={set("via")} className="flex-[3_1_220px]" />
            <Field id="num" label="Numero" value={v.numero} onChange={set("numero")} className="flex-[1_1_80px]" />
            <Field id="cap" label="CAP" value={v.cap} onChange={set("cap")} inputMode="numeric" className="flex-[1_1_80px]" />
            <Field id="loc" label="Località" value={v.localita} onChange={set("localita")} className="flex-[3_1_180px]" />
            <div className="flex min-w-0 flex-[1_1_140px] flex-col gap-1">
              <label htmlFor="paese" className="label">Paese</label>
              <select id="paese" value={v.paese} onChange={(e) => set("paese")(e.target.value)} className="field h-11 text-sm">
                <option value="CH">Svizzera</option>
                <option value="LI">Liechtenstein</option>
              </select>
            </div>
            <Field id="tel" label="Telefono" type="tel" value={v.telefono} onChange={set("telefono")} />
            <Field id="mail" label="Email (su PDF e firma)" type="email" value={v.email} onChange={set("email")} />
            <Field id="niva" label="Numero IVA (se iscritti)" value={v.numeroIva} onChange={set("numeroIva")} placeholder="CHE-123.456.789 IVA" />
            <Field id="iban" label="IBAN o QR-IBAN (conto CHF)" value={v.iban} onChange={set("iban")} placeholder="CH00 0000 0000 0000 0000 0" className="flex-[2_1_260px]" />
            <Field id="termini" label="Pagamento a (giorni)" type="number" min={0} max={365} value={v.terminiPagamento} onChange={set("terminiPagamento")} className="flex-[1_1_120px]" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={pending} className="btn-a-gold">Salva dati</button>
            <span className="flex items-center gap-2 text-sm text-muted">
              QR-fattura: <Chip tone={qr.ok ? "green" : "yellow"}>{qr.ok ? "attiva" : "non attiva"}</Chip> {qr.text}
            </span>
          </div>
          <p className="m-0 text-xs text-muted">I dati valgono per i prossimi PDF ed email, anche per le fatture già emesse quando le riscarichi. I contatti mostrati sul sito pubblico restano quelli in <code>src/lib/site.ts</code>.</p>
        </form>

        <form
          className="panel flex min-w-0 flex-[2_1_320px] flex-col gap-4 p-5 md:p-7"
          aria-labelledby="h-iva"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => saveVat(iva.attiva, iva.aliquota));
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="h-iva" className="m-0 font-display text-lg font-bold">IVA</h2>
            <Chip tone={ditta.ivaAttiva ? "green" : "grey"}>{ditta.ivaAttiva ? `Attiva ${formatRate(ditta.ivaBp)}` : "Disattivata"}</Chip>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
            <input type="checkbox" checked={iva.attiva} onChange={(e) => setIva({ ...iva, attiva: e.target.checked })} className="h-5 w-5 accent-[#C9A94A]" />
            Applica l&apos;IVA a preventivi e fatture
          </label>
          <div className="flex items-end gap-2">
            <div className="flex w-32 flex-col gap-1">
              <label htmlFor="aliquota" className="label">Aliquota (%)</label>
              <input id="aliquota" inputMode="decimal" value={iva.aliquota} onChange={(e) => setIva({ ...iva, aliquota: e.target.value })} disabled={!iva.attiva} className="field h-11 text-sm disabled:opacity-50" />
            </div>
            <button type="submit" disabled={pending || !ivaChanged} className="btn-a-dark">Salva IVA</button>
          </div>
          <div className="flex flex-col gap-1.5 text-[13px] text-muted">
            <p className="m-0">La modifica vale subito per richieste e preventivi in bozza ({bozze.preventivi}), per le fatture in bozza ({bozze.fatture}) e per tutti i nuovi documenti.</p>
            <p className="m-0">Preventivi già inviati o accettati e fatture emesse tengono l&apos;aliquota con cui sono stati fatti.</p>
            <p className="m-0">Attivala solo se sei iscritto al registro IVA: l&apos;IVA indicata in fattura è comunque dovuta all&apos;AFC.</p>
          </div>
        </form>
      </div>
    </>
  );
}
