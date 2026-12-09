import assert from "node:assert/strict";
import { test } from "node:test";
import { isQRReferenceValid, isSCORReferenceValid } from "swissqrbill/utils";
import { parseAddress, paymentReference, qrBillData } from "./qrbill";

const company = { ragioneSociale: "NR Event Solutions", titolare: "Mario Rossi", via: "Via Test", numero: "1", cap: "6900", localita: "Lugano", paese: "CH", iban: "CH44 3199 9123 0008 8901 2" };

test("riferimento QR con QR-IBAN, RF con IBAN normale", () => {
  const qrr = paymentReference("F-2026-001", "CH4431999123000889012");
  assert.equal(qrr.length, 27);
  assert.ok(isQRReferenceValid(qrr));
  const scor = paymentReference("F-2026-001", "CH9300762011623852957");
  assert.match(scor, /^RF\d{2}2026001$/);
  assert.ok(isSCORReferenceValid(scor));
});

test("indirizzo del cliente", () => {
  assert.deepEqual(parseAddress("Mario Rossi", "Via Roma 12\n6900 Lugano"), { name: "Mario Rossi", address: "Via Roma 12", zip: "6900", city: "Lugano", country: "CH" });
  assert.equal(parseAddress("Mario", "solo una riga"), null);
  assert.equal(parseAddress("Mario", "Via Roma 12\nLugano"), null);
});

test("niente QR con dati segnaposto", () => {
  assert.ok("error" in qrBillData({ ...company, iban: "[IBAN]" }, { codice: "F-2026-001", cliente: "X", indirizzo: "", totale: 100 }));
  assert.ok("error" in qrBillData({ ...company, via: "[Via]" }, { codice: "F-2026-001", cliente: "X", indirizzo: "", totale: 100 }));
  const ok = qrBillData(company, { codice: "F-2026-001", cliente: "Mario", indirizzo: "Via Roma 12\n6900 Lugano", totale: 441535 });
  assert.ok("data" in ok && ok.data.amount === 4415.35 && ok.data.debtor?.city === "Lugano");
  assert.equal("data" in ok && ok.data.creditor.name, "Mario Rossi");
  const brand = qrBillData({ ...company, titolare: "" }, { codice: "F-2026-001", cliente: "X", indirizzo: "", totale: 100 });
  assert.equal("data" in brand && brand.data.creditor.name, "NR Event Solutions");
});
