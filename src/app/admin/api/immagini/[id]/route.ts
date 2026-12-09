import { getUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { MAX_IMAGES, MAX_UPLOAD_BYTES, SharpMissing, saveImage } from "@/lib/media";

// Caricamento foto di un articolo (Magazzino). Route handler e non Server Action:
// le Server Action hanno un limite di 1 MB sul corpo della richiesta, troppo poco per le foto da telefono.
export async function POST(request: Request, ctx: RouteContext<"/admin/api/immagini/[id]">) {
  const user = await getUser();
  if (!user) return Response.json({ ok: false, message: "Sessione scaduta: accedi di nuovo." }, { status: 401 });
  const { id } = await ctx.params;
  const art = await db.articolo.findUnique({ where: { id }, select: { immagini: true, nome: true } });
  if (!art) return Response.json({ ok: false, message: "Articolo non trovato." }, { status: 404 });

  const form = await request.formData().catch(() => null);
  const files = (form?.getAll("file") ?? []).filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return Response.json({ ok: false, message: "Nessuna foto ricevuta." }, { status: 400 });
  if (art.immagini.length + files.length > MAX_IMAGES) {
    return Response.json({ ok: false, message: `Al massimo ${MAX_IMAGES} foto per articolo (ora ${art.immagini.length}).` }, { status: 400 });
  }

  const saved: string[] = [];
  for (const f of files) {
    if (f.size > MAX_UPLOAD_BYTES) return Response.json({ ok: false, message: `${f.name}: file troppo grande (max 15 MB).` }, { status: 400 });
    try {
      saved.push(await saveImage(Buffer.from(await f.arrayBuffer())));
    } catch (e) {
      if (e instanceof SharpMissing) {
        console.error(e.message);
        return Response.json({ ok: false, message: "Elaborazione foto non disponibile sul server (sharp): rifai .\\install.cmd update -Force e, se resta, manda il log." }, { status: 500 });
      }
      if (e instanceof Error && /ENOENT|EACCES|EPERM/.test(e.message)) {
        console.error("Salvataggio foto:", e);
        return Response.json({ ok: false, message: `Impossibile salvare la foto nella cartella UPLOAD_DIR: ${e.message}` }, { status: 500 });
      }
      return Response.json({ ok: false, message: `${f.name}: non è un'immagine leggibile (usa JPG, PNG o WebP).` }, { status: 400 });
    }
  }
  // Rilegge e aggiunge in coda: due caricamenti insieme non si cancellano a vicenda.
  await db.$transaction(async (tx) => {
    const cur = await tx.articolo.findUniqueOrThrow({ where: { id }, select: { immagini: true } });
    await tx.articolo.update({ where: { id }, data: { immagini: [...cur.immagini, ...saved] } });
  });
  return Response.json({ ok: true, message: saved.length === 1 ? `Foto aggiunta a ${art.nome}` : `${saved.length} foto aggiunte a ${art.nome}` });
}
