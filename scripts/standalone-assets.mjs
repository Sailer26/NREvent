// Dopo `next build`: copia public/ e .next/static/ nella build standalone, così
// `node .next/standalone/server.js` serve anche immagini, CSS e JS (come nel Dockerfile).
// Copia anche sharp (foto degli articoli) per intero: il tracciamento della build non prende
// le DLL di libvips su Windows, e senza di esse sharp non si carica.
import { cpSync, existsSync, readdirSync } from "node:fs";

if (existsSync(".next/standalone")) {
  cpSync("public", ".next/standalone/public", { recursive: true });
  cpSync(".next/static", ".next/standalone/.next/static", { recursive: true });
  const mods = ["sharp", "detect-libc", "semver", ...(existsSync("node_modules/@img") ? readdirSync("node_modules/@img").map((d) => `@img/${d}`) : [])];
  for (const m of mods) {
    if (existsSync(`node_modules/${m}`)) cpSync(`node_modules/${m}`, `.next/standalone/node_modules/${m}`, { recursive: true });
  }
}
