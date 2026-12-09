import { getUser } from "@/lib/auth/session";
import { categoryLabel, categories } from "@/lib/categories";
import { stockPdf, stockRows } from "@/lib/pdf/magazzino";

// Elenco del magazzino in PDF, diviso per categoria. ?categoria=AUDIO per una sola categoria.
export async function GET(req: Request) {
  if (!(await getUser())) return new Response("Non autorizzato", { status: 401 });
  const cat = categories.find((c) => c.db === new URL(req.url).searchParams.get("categoria"))?.db;
  const pdf = await stockPdf(await stockRows(cat), cat ? `Magazzino: ${categoryLabel(cat)}` : "Elenco magazzino");
  const day = new Date().toISOString().slice(0, 10);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="magazzino-${cat ? cat.toLowerCase() + "-" : ""}${day}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
