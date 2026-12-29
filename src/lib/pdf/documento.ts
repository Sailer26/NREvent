import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import PDFDocument from "pdfkit";
import { SwissQRBill } from "swissqrbill/pdf";
import { formatDay } from "@/lib/dates";
import { formatCHF, formatRate, lineAmount, lineDiscount, totals, type DocDiscount, type IvaBp, type LineInput } from "@/lib/money";
import { qrBillData } from "@/lib/qrbill";
import type { Ditta } from "@/lib/settings";

/** dettagli: contenuto di un kit, stampato come elenco puntato sotto il nome. */
export type DocLine = LineInput & { descrizione: string; dettagli?: string[] };

export type DocInput = {
  tipo: "Preventivo" | "Fattura";
  codice: string;
  data: Date;
  scadenza?: Date | null;
  cliente: string[]; // nome, azienda, indirizzo…
  evento?: string;
  righe: DocLine[];
  ivaBp: IvaBp;
  sconto?: DocDiscount;
  note?: string;
  riferimento?: string; // es. "Rif. preventivo P-2026-003"
  bozza?: boolean;
  /** Solo fatture: aggiunge la sezione di pagamento QR (se i dati della ditta sono completi). */
  qr?: { cliente: string; indirizzo: string };
};

const INK = "#0E0E0E";
const MUTED = "#5C5A52";
const GOLD = "#C9A94A";
const LINE = "#E4DFD0";

let logo: Promise<Buffer | null> | undefined;
const loadLogo = () => (logo ??= readFile(path.join(process.cwd(), "public", "logo.png")).catch(() => null));

const money = (cents: number) => formatCHF(cents, false);

/** Genera il PDF A4 di un preventivo o di una fattura. Restituisce anche l'eventuale motivo per cui manca il QR. */
export async function renderDocumento(d: DocInput, c: Ditta): Promise<{ pdf: Buffer; qrMissing?: string }> {
  const doc = new PDFDocument({ size: "A4", margin: 50, info: { Title: `${d.tipo} ${d.codice}`, Author: c.ragioneSociale } });
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve) => doc.on("end", () => resolve(Buffer.concat(chunks))));

  const L = 50;
  const R = doc.page.width - 50;
  const W = R - L;

  // Intestazione
  const img = await loadLogo();
  if (img) doc.image(img, L, 45, { height: 40 });
  else doc.font("Helvetica-Bold").fontSize(16).fillColor(INK).text(c.ragioneSociale, L, 55);
  doc.font("Helvetica-Bold").fontSize(9).fillColor(INK).text(c.ragioneSociale, L, 45, { width: W, align: "right" });
  doc
    .font("Helvetica")
    .fillColor(MUTED)
    .text(
      [
        c.titolare ? `di ${c.titolare}` : "",
        `${c.via} ${c.numero}`.trim(),
        `${c.cap} ${c.localita}`.trim() + (c.paese === "LI" ? ", Liechtenstein" : c.localita ? ", Svizzera" : ""),
        [c.email, c.telefono].filter(Boolean).join(" · "),
        c.numeroIva,
      ]
        .filter(Boolean)
        .join("\n"),
      { width: W, align: "right" },
    );

  // Cliente e titolo
  const top = 150;
  doc.font("Helvetica-Bold").fontSize(10).fillColor(INK).text(d.cliente[0] ?? "", L, top, { width: W / 2 });
  doc.font("Helvetica").text(d.cliente.slice(1).filter(Boolean).join("\n"), { width: W / 2 });
  const leftEnd = doc.y;
  doc.font("Helvetica-Bold").fontSize(18).text(`${d.tipo} ${d.codice}`, L + W / 2, top, { width: W / 2, align: "right" });
  doc.font("Helvetica").fontSize(9.5).fillColor(MUTED);
  const meta = [`Data: ${formatDay(d.data)}`];
  if (d.scadenza) meta.push(`Scadenza: ${formatDay(d.scadenza)}`);
  if (d.riferimento) meta.push(d.riferimento);
  doc.text(meta.join("\n"), { width: W / 2, align: "right" });
  if (d.bozza) doc.font("Helvetica-Bold").fillColor("#8A2A1E").text("BOZZA", { width: W / 2, align: "right" });
  let y = Math.max(leftEnd, doc.y) + 25;

  if (d.evento) {
    doc.font("Helvetica").fontSize(10).fillColor(INK).text(d.evento, L, y, { width: W });
    y = doc.y + 18;
  }

  // Tabella voci
  const cols = [
    { label: "Descrizione", x: L, w: W * 0.4, align: "left" as const },
    { label: "Qtà", x: L + W * 0.4, w: W * 0.07, align: "right" as const },
    { label: "Unità", x: L + W * 0.47, w: W * 0.12, align: "right" as const },
    { label: "Giorni", x: L + W * 0.59, w: W * 0.08, align: "right" as const },
    { label: "Prezzo CHF", x: L + W * 0.67, w: W * 0.15, align: "right" as const },
    { label: "Importo CHF", x: L + W * 0.82, w: W * 0.18, align: "right" as const },
  ];
  const header = () => {
    doc.font("Helvetica-Bold").fontSize(9).fillColor(INK);
    cols.forEach((col) => doc.text(col.label, col.x, y, { width: col.w, align: col.align }));
    y += 15;
    doc.moveTo(L, y).lineTo(R, y).lineWidth(1).strokeColor(INK).stroke();
    y += 7;
  };
  header();
  doc.font("Helvetica").fontSize(9.5);
  const descW = cols[0].w - 8;
  const bullets = (r: DocLine) => (r.dettagli ?? []).map((v) => `•  ${v}`).join("\n");
  // Sotto la descrizione: lo sconto della voce, poi il contenuto del kit.
  const extra = (r: DocLine) => [r.scontoBp ? `Sconto ${formatRate(r.scontoBp)} (-${money(lineDiscount(r))})` : "", bullets(r)].filter(Boolean).join("\n");
  for (const r of d.righe) {
    const list = extra(r);
    doc.font("Helvetica").fontSize(9.5);
    const hName = doc.heightOfString(r.descrizione, { width: descW });
    doc.fontSize(8.5);
    const hList = list ? doc.heightOfString(list, { width: descW - 10 }) + 3 : 0;
    doc.fontSize(9.5);
    const h = hName + hList;
    if (y + h > doc.page.height - 120) {
      doc.addPage();
      y = 50;
      header();
      doc.font("Helvetica").fontSize(9.5);
    }
    // Unità del prezzo: al giorno, oppure fisso al pezzo (i giorni non contano).
    const cells = [r.descrizione, String(r.quantita), r.forfait ? "pz." : "al giorno", r.forfait ? "-" : String(r.giorni), money(r.prezzoUnit), money(lineAmount(r))];
    doc.fillColor(INK);
    cells.forEach((t, i) => doc.text(t, cols[i].x, y, { width: i === 0 ? descW : cols[i].w, align: cols[i].align }));
    if (list) {
      doc.fontSize(8.5).fillColor(MUTED).text(list, L + 10, y + hName + 3, { width: descW - 10 });
      doc.fontSize(9.5).fillColor(INK);
    }
    y += Math.max(h, 12) + 6;
    doc.moveTo(L, y - 3).lineTo(R, y - 3).lineWidth(0.5).strokeColor(LINE).stroke();
  }
  if (d.righe.length === 0) {
    doc.fillColor(MUTED).text("Nessuna voce.", L, y);
    y += 18;
  }

  // Totali
  const t = totals(d.righe, d.ivaBp, d.sconto);
  if (y > doc.page.height - 200) {
    doc.addPage();
    y = 50;
  }
  y += 10;
  const tx = L + W * 0.55;
  const tw = W * 0.45;
  const row = (label: string, value: string, bold = false) => {
    doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 12 : 9.5).fillColor(INK);
    doc.text(label, tx, y, { width: tw / 2 });
    doc.text(value, tx + tw / 2, y, { width: tw / 2, align: "right" });
    y += bold ? 20 : 15;
  };
  if (t.sconto > 0) {
    row("Subtotale", `CHF ${money(t.subtotale)}`);
    row(`Sconto${d.sconto?.scontoBp ? ` ${formatRate(d.sconto.scontoBp)}` : ""}`, `- CHF ${money(t.sconto)}`);
  }
  row("Imponibile", `CHF ${money(t.imponibile)}`);
  if (d.ivaBp > 0) row(`IVA ${formatRate(d.ivaBp)}`, `CHF ${money(t.iva)}`);
  if (t.arrotondamento > 0) row("Arrotondamento", `CHF ${money(t.arrotondamento)}`);
  doc.moveTo(tx, y).lineTo(R, y).lineWidth(1).strokeColor(INK).stroke();
  y += 6;
  row("Totale", `CHF ${money(t.totale)}`, true);
  y += 10;

  doc.font("Helvetica").fontSize(9.5).fillColor(INK);
  if (d.tipo === "Fattura") {
    doc.text(`Pagamento entro ${c.terminiPagamento} giorni${d.qr ? " con la sezione di pagamento qui sotto" : ""} indicando il numero ${d.codice}.`, L, y, { width: W });
  } else {
    doc.text(`Importi in CHF${d.ivaBp > 0 ? "; l'IVA è calcolata sul totale" : ""}. Il materiale viene riservato alla conferma dell'offerta.`, L, y, { width: W });
  }
  if (d.note) doc.moveDown(0.6).fillColor(MUTED).text(d.note, { width: W });
  doc.moveDown(0.6).fillColor(GOLD).text("Grazie per la fiducia.", { width: W });

  let qrMissing: string | undefined;
  if (d.qr) {
    const q = qrBillData(c, { codice: d.codice, cliente: d.qr.cliente, indirizzo: d.qr.indirizzo, totale: t.totale });
    if ("data" in q) {
      // La sezione di pagamento va in nero (norma SIX): la libreria usa il colore corrente.
      doc.fillColor("black").strokeColor("black");
      new SwissQRBill(q.data, { language: "IT" }).attachTo(doc);
    }
    else qrMissing = q.error;
  }

  doc.end();
  return { pdf: await done, qrMissing };
}
