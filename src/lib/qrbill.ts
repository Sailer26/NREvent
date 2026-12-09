import { calculateQRReferenceChecksum, calculateSCORReferenceChecksum, isIBANValid, isQRIBAN } from "swissqrbill/utils";
import type { Data, Debtor } from "swissqrbill/types";

export type CompanyData = { ragioneSociale: string; titolare: string; via: string; numero: string; cap: string; localita: string; paese: string; iban: string };

const placeholder = (s: string) => !s.trim() || /\[.*\]/.test(s);

/**
 * Riferimento di pagamento ricavato dal numero di fattura (F-2026-001 → 2026001):
 * QR-riferimento (27 cifre) con un QR-IBAN, altrimenti riferimento creditore RF (ISO 11649).
 */
export function paymentReference(codice: string, iban: string): string {
  const digits = codice.replace(/\D/g, "").slice(-20) || "0";
  if (isQRIBAN(iban.replace(/\s/g, ""))) {
    const body = digits.padStart(26, "0");
    return body + calculateQRReferenceChecksum(body);
  }
  return `RF${calculateSCORReferenceChecksum(digits)}${digits}`;
}

/** "Via Roma 12\n6900 Lugano" → indirizzo strutturato del debitore, o null se non riconoscibile. */
export function parseAddress(nome: string, indirizzo: string): Debtor | null {
  const lines = indirizzo.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2 || !nome.trim()) return null;
  const m = lines.at(-1)!.match(/^(?:(CH|LI)[- ])?(\d{4})\s+(.+)$/i);
  if (!m) return null;
  return { name: nome.trim().slice(0, 70), address: lines.at(-2)!.slice(0, 70), zip: m[2], city: m[3].slice(0, 35), country: (m[1] ?? (m[2].startsWith("94") ? "LI" : "CH")).toUpperCase() };
}

export function qrBillData(c: CompanyData, f: { codice: string; cliente: string; indirizzo: string; totale: number }): { data: Data } | { error: string } {
  const iban = c.iban.replace(/\s/g, "");
  if (placeholder(c.iban) || !isIBANValid(iban)) return { error: "IBAN della ditta mancante o non valido" };
  if ([c.via, c.cap, c.localita].some(placeholder)) return { error: "Indirizzo della ditta da compilare" };
  const debtor = parseAddress(f.cliente, f.indirizzo);
  return {
    data: {
      currency: "CHF",
      amount: f.totale / 100,
      reference: paymentReference(f.codice, iban),
      message: `Fattura ${f.codice}`,
      creditor: {
        account: iban,
        // Beneficiario = intestatario del conto (la banca lo confronta con il conto).
        name: (c.titolare.trim() || c.ragioneSociale).slice(0, 70),
        address: c.via,
        buildingNumber: placeholder(c.numero) ? undefined : c.numero,
        zip: c.cap,
        city: c.localita,
        country: c.paese,
      },
      ...(debtor ? { debtor } : {}),
    },
  };
}
