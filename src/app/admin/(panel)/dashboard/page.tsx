import type { Metadata } from "next";
import { todayUTC } from "@/lib/admin/status";
import { requireUser } from "@/lib/auth/session";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { formatCHF, totals } from "@/lib/money";
import { currentRate, getSettings } from "@/lib/settings";
import { DashboardView, type Todo } from "./DashboardView";

export const metadata: Metadata = { title: "Dashboard" };

const DAY = 86_400_000;
const MESI = [
  "gen",
  "feb",
  "mar",
  "apr",
  "mag",
  "giu",
  "lug",
  "ago",
  "set",
  "ott",
  "nov",
  "dic",
];

export default async function DashboardPage() {
  await requireUser();
  return <DashboardView {...await load(new Date())} />;
}

async function load(
  now: Date,
): Promise<React.ComponentProps<typeof DashboardView>> {
  const today = todayUTC(now);
  const from12 = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11, 1),
  );

  const [
    inAttesa,
    daFatturareQ,
    scadute,
    fuori,
    prossimi,
    emesse,
    articoli,
    inviatiVecchi,
    rientri,
    fatti,
    ditta,
  ] = await Promise.all([
    db.preventivo.count({ where: { stato: "INVIATO" } }),
    db.preventivo.findMany({
      where: { stato: "ACCETTATO", fatture: { none: {} } },
      select: {
        ivaBp: true,
        scontoBp: true,
        scontoFisso: true,
        righe: { select: { quantita: true, giorni: true, prezzoUnit: true, forfait: true, scontoBp: true } },
      },
    }),
    db.fattura.findMany({
      where: { stato: "EMESSA", scadenza: { lt: today } },
      orderBy: { scadenza: "asc" },
      select: {
        id: true,
        codice: true,
        cliente: true,
        totale: true,
        scadenza: true,
        solleciti: true,
      },
    }),
    db.articolo.aggregate({ _sum: { fuoriSede: true } }),
    db.preventivo.findMany({
      where: {
        stato: { in: ["ACCETTATO", "INVIATO"] },
        OR: [
          { dataFine: { gte: today } },
          { dataFine: null, dataInizio: { gte: today } },
        ],
      },
      orderBy: { dataInizio: "asc" },
      take: 12,
      select: {
        id: true,
        codice: true,
        stato: true,
        tipoEvento: true,
        nome: true,
        azienda: true,
        dataInizio: true,
        dataFine: true,
      },
    }),
    db.fattura.findMany({
      where: { stato: { in: ["EMESSA", "PAGATA"] }, emessaIl: { gte: from12 } },
      select: { emessaIl: true, imponibile: true },
    }),
    db.articolo.findMany({
      where: { quantitaTotale: { gt: 0 } },
      select: {
        id: true,
        nome: true,
        quantitaTotale: true,
        fuoriSede: true,
        inRiparazione: true,
      },
    }),
    db.preventivo.findMany({
      where: {
        stato: "INVIATO",
        inviatoAt: { lte: new Date(now.getTime() - 10 * DAY) },
      },
      select: {
        id: true,
        codice: true,
        nome: true,
        azienda: true,
        inviatoAt: true,
      },
    }),
    db.preventivo.findMany({
      where: {
        stato: "ACCETTATO",
        dataFine: {
          gte: new Date(today.getTime() - 7 * DAY),
          lte: new Date(today.getTime() + 3 * DAY),
        },
      },
      orderBy: { dataFine: "asc" },
      select: {
        id: true,
        tipoEvento: true,
        nome: true,
        azienda: true,
        dataFine: true,
      },
    }),
    db.promemoriaFatto.findMany({ select: { chiave: true } }),
    getSettings(),
  ]);

  const done = new Set(fatti.map((f) => f.chiave));
  const rate = currentRate(ditta);
  const daFatturare = daFatturareQ.reduce(
    (s, q) => s + totals(q.righe, q.ivaBp ?? rate, q).totale,
    0,
  );
  const cliente = (p: { nome: string; azienda: string | null }) =>
    p.azienda || p.nome;

  // Fatturato (imponibile) per mese di emissione, ultimi 12 mesi.
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(
      Date.UTC(from12.getUTCFullYear(), from12.getUTCMonth() + i, 1),
    );
    return {
      key: `${d.getUTCFullYear()}-${d.getUTCMonth()}`,
      label: MESI[d.getUTCMonth()],
      value: 0,
    };
  });
  for (const f of emesse) {
    const m = months.find(
      (x) =>
        x.key ===
        `${f.emessaIl!.getUTCFullYear()}-${f.emessaIl!.getUTCMonth()}`,
    );
    if (m) m.value += f.imponibile;
  }

  const check = articoli
    .map((a) => ({
      id: a.id,
      nome: a.nome,
      tot: a.quantitaTotale,
      free: a.quantitaTotale - a.fuoriSede - a.inRiparazione,
      rep: a.inRiparazione,
    }))
    .filter((a) => a.rep > 0 || a.free / a.tot < 0.5)
    .sort((a, b) => a.free / a.tot - b.free / b.tot)
    .slice(0, 6);

  const todos: Todo[] = [
    ...scadute.map((f) => ({
      key: `sollecito:${f.id}:${f.solleciti}`,
      text: `Sollecitare fattura scaduta ${f.codice} — ${f.cliente}`,
      amount: formatCHF(f.totale),
      href: `/admin/fatture?id=${f.id}`,
    })),
    ...inviatiVecchi.map((p) => ({
      key: `richiamo:${p.id}`,
      text: `Richiamare ${cliente(p)}: ${p.codice} senza risposta da ${Math.floor((now.getTime() - p.inviatoAt!.getTime()) / DAY)} giorni`,
      href: `/admin/preventivi?id=${p.id}`,
    })),
    ...rientri.map((p) => ({
      key: `rientro:${p.id}`,
      text: `Rientro attrezzature — ${p.tipoEvento || cliente(p)} (${formatDay(p.dataFine!)})`,
      href: `/admin/magazzino`,
    })),
  ].map((t) => ({ ...t, done: done.has(t.key) }));

  return {
    kpi: {
      inAttesa,
      daFatturare: formatCHF(daFatturare),
      scadute: scadute.length,
      scaduteImporto: formatCHF(scadute.reduce((s, f) => s + f.totale, 0)),
      fuoriSede: fuori._sum.fuoriSede ?? 0,
    },
    prossimi: prossimi.map((p) => ({
      id: p.id,
      codice: p.codice,
      evento: p.tipoEvento || "Evento",
      cliente: cliente(p),
      date: p.dataInizio
        ? p.dataFine && p.dataFine.getTime() !== p.dataInizio.getTime()
          ? `${formatDay(p.dataInizio)} – ${formatDay(p.dataFine)}`
          : formatDay(p.dataInizio)
        : "—",
      confermato: p.stato === "ACCETTATO",
    })),
    months: months.map(({ label, value }) => ({ label, value })),
    check,
    todos,
  };
}
