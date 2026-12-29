// Anagrafica clienti: etichette e indirizzo di fatturazione (usati da admin e azioni).

export type ClientData = { nome: string; azienda: string; email: string; telefono: string; via: string; cap: string; localita: string; paese: string; note: string };
export type ClientDTO = ClientData & { id: string };

export const emptyClient: ClientData = { nome: "", azienda: "", email: "", telefono: "", via: "", cap: "", localita: "", paese: "CH", note: "" };

/** "Azienda — Nome", oppure solo uno dei due. */
export const clientLabel = (c: Pick<ClientData, "nome" | "azienda">) => [c.azienda, c.nome].filter(Boolean).join(" — ") || "[Cliente senza nome]";

/** Indirizzo su più righe per la fattura: "c.a." se c'è un'azienda, via, CAP e località (le ultime due righe servono alla QR-fattura). */
export function clientAddress(c: ClientData): string {
  const paese = c.paese && c.paese !== "CH" && c.paese !== "LI" ? c.paese : "";
  const loc = `${c.cap} ${c.localita}`.trim();
  return [c.azienda && c.nome ? `c.a. ${c.nome}` : "", c.via, paese ? `${paese}-${loc}` : loc].filter(Boolean).join("\n");
}
