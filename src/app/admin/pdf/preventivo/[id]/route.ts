import { getUser } from "@/lib/auth/session";
import { quotePdf } from "@/lib/pdf/loaders";

export async function GET(_req: Request, ctx: RouteContext<"/admin/pdf/preventivo/[id]">) {
  if (!(await getUser())) return new Response("Non autorizzato", { status: 401 });
  const { id } = await ctx.params;
  const file = await quotePdf(id);
  if (!file) return new Response("Non trovato", { status: 404 });
  return new Response(new Uint8Array(file.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${file.filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
