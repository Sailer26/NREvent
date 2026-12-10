import { getUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { stockPdf, stockRows } from "@/lib/pdf/magazzino";

// Elenco del magazzino in PDF, diviso per categoria. ?categoria=<slug> per una sola categoria (es. audio).
export async function GET(req: Request) {
  if (!(await getUser())) return new Response("Non autorizzato", { status: 401 });
  const slug = new URL(req.url).searchParams.get("categoria");
  const cat = slug ? await db.categoria.findUnique({ where: { slug }, select: { id: true, slug: true, nome: true } }) : null;
  const pdf = await stockPdf(await stockRows(cat?.id), cat ? `Magazzino: ${cat.nome}` : "Elenco magazzino");
  const day = new Date().toISOString().slice(0, 10);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="magazzino-${cat ? cat.slug + "-" : ""}${day}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
