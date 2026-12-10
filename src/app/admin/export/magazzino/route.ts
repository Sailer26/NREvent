import { getUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { stockCsv, stockRows } from "@/lib/pdf/magazzino";

// Elenco del magazzino per Excel (CSV con punto e virgola). ?categoria=<slug> per una sola categoria (es. audio).
export async function GET(req: Request) {
  if (!(await getUser())) return new Response("Non autorizzato", { status: 401 });
  const slug = new URL(req.url).searchParams.get("categoria");
  const cat = slug ? await db.categoria.findUnique({ where: { slug }, select: { id: true, slug: true, nome: true } }) : null;
  const day = new Date().toISOString().slice(0, 10);
  return new Response(stockCsv(await stockRows(cat?.id)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="magazzino-${cat ? cat.slug + "-" : ""}${day}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
