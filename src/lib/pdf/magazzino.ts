import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import PDFDocument from "pdfkit";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { formatCHF } from "@/lib/money";
import { getSettings } from "@/lib/settings";

// Elenco completo del magazzino, diviso per categoria: PDF da stampare e CSV per Excel.

export type StockRow = {
  codice: string;
  nome: string;
  categoria: string; // nome
  ordineCat: number;
  posizione: string;
  totale: number;
  inSede: number;
  fuoriSede: number;
  inRiparazione: number;
  prezzoGiorno: number;
  pubblico: boolean;
};

export async function stockRows(categoriaId?: string): Promise<StockRow[]> {
  const rows = await db.articolo.findMany({
    where: categoriaId ? { categoriaId } : undefined,
    orderBy: [{ categoria: { ordine: "asc" } }, { categoria: { nome: "asc" } }, { codice: "asc" }],
    select: { codice: true, nome: true, categoria: { select: { nome: true, ordine: true } }, posizione: true, quantitaTotale: true, fuoriSede: true, inRiparazione: true, prezzoGiorno: true, pubblico: true },
  });
  return rows.map((a) => ({
    codice: a.codice,
    nome: a.nome,
    categoria: a.categoria.nome,
    ordineCat: a.categoria.ordine,
    posizione: a.posizione,
    totale: a.quantitaTotale,
    inSede: Math.max(0, a.quantitaTotale - a.fuoriSede - a.inRiparazione),
    fuoriSede: a.fuoriSede,
    inRiparazione: a.inRiparazione,
    prezzoGiorno: a.prezzoGiorno,
    pubblico: a.pubblico,
  }));
}

/** Righe raggruppate per categoria, nell'ordine in cui arrivano (già ordinate per categoria). */
export function byCategory(rows: StockRow[]) {
  const groups: { label: string; rows: StockRow[] }[] = [];
  for (const r of rows) {
    const last = groups.at(-1);
    if (last?.label === r.categoria) last.rows.push(r);
    else groups.push({ label: r.categoria, rows: [r] });
  }
  return groups;
}

/** CSV per Excel svizzero: punto e virgola, BOM UTF-8, a capo CRLF. */
export function stockCsv(rows: StockRow[]): string {
  const cell = (v: string | number) => {
    const s = String(v);
    return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ["Categoria", "Codice", "Articolo", "Posizione", "Totale", "Disponibili in sede", "Fuori sede", "In riparazione", "CHF/giorno", "Sul sito"];
  const lines = byCategory(rows).flatMap((g) =>
    g.rows.map((r) => [g.label, r.codice, r.nome, r.posizione, r.totale, r.inSede, r.fuoriSede, r.inRiparazione, formatCHF(r.prezzoGiorno, false).replace(/'/g, ""), r.pubblico ? "sì" : "no"]),
  );
  return "﻿" + [head, ...lines].map((l) => l.map(cell).join(";")).join("\r\n") + "\r\n";
}

const INK = "#0E0E0E";
const MUTED = "#5C5A52";
const GOLD = "#C9A94A";
const LINE = "#E4DFD0";

export async function stockPdf(rows: StockRow[], titolo: string): Promise<Buffer> {
  const ditta = await getSettings();
  const doc = new PDFDocument({ size: "A4", margin: 40, bufferPages: true, info: { Title: titolo, Author: ditta.ragioneSociale } });
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve) => doc.on("end", () => resolve(Buffer.concat(chunks))));

  const L = 40;
  const R = doc.page.width - 40;
  const W = R - L;
  const bottom = doc.page.height - 50;

  const logo = await readFile(path.join(process.cwd(), "public", "logo.png")).catch(() => null);
  if (logo) doc.image(logo, L, 36, { height: 34 });
  doc.font("Helvetica-Bold").fontSize(16).fillColor(INK).text(titolo, L, 40, { width: W, align: "right" });
  doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(`${ditta.ragioneSociale} · ${formatDay(new Date())} · ${rows.length} articoli`, L, doc.y + 2, { width: W, align: "right" });
  let y = 95;

  const cols = [
    { label: "Codice", w: 0.1, align: "left" as const },
    { label: "Articolo", w: 0.3, align: "left" as const },
    { label: "Posizione", w: 0.16, align: "left" as const },
    { label: "Tot.", w: 0.07, align: "right" as const },
    { label: "In sede", w: 0.09, align: "right" as const },
    { label: "Fuori", w: 0.07, align: "right" as const },
    { label: "Rip.", w: 0.07, align: "right" as const },
    { label: "CHF/g", w: 0.14, align: "right" as const },
  ];
  const xs: number[] = [];
  cols.reduce((x, c) => (xs.push(x), x + c.w * W), L);
  const cellText = (t: string, i: number, yy: number) => doc.text(t, xs[i] + (i ? 4 : 0), yy, { width: cols[i].w * W - 4, align: cols[i].align, lineBreak: true });

  const tableHead = () => {
    doc.font("Helvetica-Bold").fontSize(8).fillColor(MUTED);
    cols.forEach((c, i) => cellText(c.label.toUpperCase(), i, y));
    y += 13;
    doc.moveTo(L, y).lineTo(R, y).lineWidth(0.8).strokeColor(INK).stroke();
    y += 5;
  };
  const newPage = () => {
    doc.addPage();
    y = 40;
  };

  for (const g of byCategory(rows)) {
    if (y + 60 > bottom) newPage();
    doc.font("Helvetica-Bold").fontSize(12).fillColor(INK).text(g.label, L, y);
    doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(`${g.rows.length} ${g.rows.length === 1 ? "articolo" : "articoli"} · ${g.rows.reduce((s, r) => s + r.totale, 0)} pezzi`, L, y + 2, { width: W, align: "right" });
    y += 18;
    doc.moveTo(L, y).lineTo(L + 40, y).lineWidth(2).strokeColor(GOLD).stroke();
    y += 8;
    tableHead();
    for (const r of g.rows) {
      doc.font("Helvetica").fontSize(9);
      const nome = r.pubblico ? r.nome : `${r.nome} (non sul sito)`;
      const h = Math.max(doc.heightOfString(nome, { width: cols[1].w * W - 4 }), doc.heightOfString(r.posizione || "-", { width: cols[2].w * W - 4 }), 11);
      if (y + h > bottom) {
        newPage();
        doc.font("Helvetica-Bold").fontSize(9).fillColor(MUTED).text(`${g.label} (continua)`, L, y);
        y += 14;
        tableHead();
        doc.font("Helvetica").fontSize(9);
      }
      doc.fillColor(INK);
      [r.codice, nome, r.posizione || "-", String(r.totale), String(r.inSede), String(r.fuoriSede || "-"), String(r.inRiparazione || "-"), formatCHF(r.prezzoGiorno, false)].forEach((t, i) => {
        doc.fillColor(i >= 5 && t === "-" ? MUTED : INK);
        cellText(t, i, y);
      });
      y += h + 5;
      doc.moveTo(L, y - 2.5).lineTo(R, y - 2.5).lineWidth(0.5).strokeColor(LINE).stroke();
    }
    y += 16;
  }
  if (rows.length === 0) doc.font("Helvetica").fontSize(10).fillColor(MUTED).text("Nessun articolo.", L, y);

  // Numero di pagina in fondo a ogni pagina.
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);
    doc.page.margins.bottom = 0; // il piè di pagina sta sotto il margine: senza questo pdfkit aprirebbe una pagina nuova
    doc.font("Helvetica").fontSize(8).fillColor(MUTED).text(`Pagina ${i + 1} di ${range.count}`, L, doc.page.height - 32, { width: W, align: "center", lineBreak: false });
  }
  doc.end();
  return done;
}
