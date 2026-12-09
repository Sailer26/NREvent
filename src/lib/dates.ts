// Date senza ora: "AAAA-MM-GG" <-> Date a mezzanotte UTC (colonne @db.Date).
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export function parseDay(s: unknown): Date | null {
  if (typeof s !== "string" || !ISO.test(s)) return null;
  const d = new Date(s + "T00:00:00Z");
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : d;
}

export function toDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Giorni di noleggio, primo e ultimo compresi (arrotondati per eccesso: un giorno iniziato conta intero). */
export function rentalDays(start: string | null | undefined, end?: string | null): number {
  const a = parseDay(start);
  if (!a) return 1;
  const b = parseDay(end) ?? a;
  const n = Math.round((b.getTime() - a.getTime()) / DAY_MS) + 1;
  return n < 1 ? 1 : n;
}

export function eachDay(start: Date, end: Date): Date[] {
  const out: Date[] = [];
  for (let t = start.getTime(); t <= end.getTime(); t += DAY_MS) out.push(new Date(t));
  return out;
}

/** "2026-12-04" -> "04.12.2026" */
export function formatDay(s: string | Date | null | undefined): string {
  if (!s) return "";
  const iso = typeof s === "string" ? s : toDay(s);
  return iso.split("-").reverse().join(".");
}
