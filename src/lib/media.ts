import "server-only";
import { randomBytes } from "node:crypto";
import path from "node:path";

// Foto degli articoli. Stanno fuori dalla cartella dell'app, così build e aggiornamenti non le cancellano:
// UPLOAD_DIR nel .env (sul server C:\nrevent-data\uploads); in sviluppo ./uploads.
// Ogni foto è salvata in due formati webp: grande (max 1600 px) e miniatura (max 600 px, suffisso -t).

export const MAX_IMAGES = 8;
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const NAME = /^[a-f0-9]{24}(-t)?\.webp$/;

// Percorsi costruiti a mano, non con path.join/resolve: la build li analizza e, con un percorso deciso
// a runtime, copierebbe tutto il progetto nella cartella standalone.
const fsp = () => import(/* turbopackIgnore: true */ "node:fs/promises");
const inDir = (dir: string, name: string) => dir.replace(/[\\/]+$/, "") + path.sep + name;

export function uploadDir(): string {
  const dir = process.env.UPLOAD_DIR;
  return dir && path.isAbsolute(dir) ? dir : process.cwd() + path.sep + (dir || "uploads");
}

/** URL pubblico della foto; miniatura con thumb. */
export function mediaUrl(name: string, thumb = false): string {
  return `/media/${thumb ? name.replace(/\.webp$/, "-t.webp") : name}`;
}

let sharpMod: Promise<typeof import("sharp")> | undefined;
async function loadSharp() {
  try {
    return (await (sharpMod ??= import("sharp"))).default;
  } catch (e) {
    sharpMod = undefined;
    throw new SharpMissing(e);
  }
}

/** sharp non si carica (pacchetto o DLL mancanti nella build). */
export class SharpMissing extends Error {
  constructor(cause: unknown) {
    super(`sharp non disponibile: ${cause instanceof Error ? cause.message : String(cause)}`);
  }
}

/** Converte e salva un'immagine caricata; restituisce il nome da salvare sull'articolo. */
export async function saveImage(input: Buffer): Promise<string> {
  const name = `${randomBytes(12).toString("hex")}.webp`;
  const { mkdir, writeFile } = await fsp();
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  // Caricato solo qui: se sharp mancasse, il resto del magazzino continua a funzionare.
  const sharp = await loadSharp();
  // rotate(): applica l'orientamento EXIF delle foto da telefono; i metadati (GPS compreso) non vengono copiati.
  const img = sharp(input, { failOn: "error" }).rotate();
  const [big, small] = await Promise.all([
    img.clone().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer(),
    img.clone().resize({ width: 600, height: 600, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer(),
  ]);
  await writeFile(inDir(dir, name), big);
  await writeFile(inDir(dir, name.replace(/\.webp$/, "-t.webp")), small);
  return name;
}

export async function deleteImage(name: string): Promise<void> {
  if (!NAME.test(name)) return;
  const { rm } = await fsp();
  const dir = uploadDir();
  await Promise.all([rm(inDir(dir, name), { force: true }), rm(inDir(dir, name.replace(/\.webp$/, "-t.webp")), { force: true })]);
}

/** Legge un file per /media; null se il nome non è valido o il file manca. */
export async function readImage(name: string): Promise<Buffer | null> {
  if (!NAME.test(name)) return null;
  try {
    const { readFile } = await fsp();
    return await readFile(inDir(uploadDir(), name));
  } catch {
    return null;
  }
}
