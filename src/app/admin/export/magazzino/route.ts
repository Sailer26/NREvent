import { getUser } from "@/lib/auth/session";
import { categories } from "@/lib/categories";
import { stockCsv, stockRows } from "@/lib/pdf/magazzino";

// Elenco del magazzino per Excel (CSV con punto e virgola). ?categoria=AUDIO per una sola categoria.
export async function GET(req: Request) {
  if (!(await getUser())) return new Response("Non autorizzato", { status: 401 });
  const cat = categories.find((c) => c.db === new URL(req.url).searchParams.get("categoria"))?.db;
  const day = new Date().toISOString().slice(0, 10);
  return new Response(stockCsv(await stockRows(cat)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="magazzino-${cat ? cat.toLowerCase() + "-" : ""}${day}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
