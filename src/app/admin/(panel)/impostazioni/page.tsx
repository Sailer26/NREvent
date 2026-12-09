import type { Metadata } from "next";
import { isQRIBAN } from "swissqrbill/utils";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { qrBillData } from "@/lib/qrbill";
import { getSettings } from "@/lib/settings";
import { SettingsView } from "./SettingsView";

export const metadata: Metadata = { title: "Impostazioni" };

export default async function ImpostazioniPage() {
  await requireUser();
  const [ditta, bozze] = await Promise.all([
    getSettings(),
    Promise.all([
      db.preventivo.count({ where: { stato: { in: ["RICHIESTA", "BOZZA"] } } }),
      db.fattura.count({ where: { stato: "BOZZA" } }),
    ]),
  ]);
  const qr = qrBillData(ditta, { codice: "F-0", cliente: "", indirizzo: "", totale: 0 });
  return (
    <SettingsView
      ditta={ditta}
      qr={
        "error" in qr
          ? { ok: false, text: qr.error }
          : { ok: true, text: `${isQRIBAN(ditta.iban.replace(/\s/g, "")) ? "QR-IBAN: riferimento QR" : "IBAN: riferimento RF"} · beneficiario ${qr.data.creditor.name}` }
      }
      bozze={{ preventivi: bozze[0], fatture: bozze[1] }}
    />
  );
}
