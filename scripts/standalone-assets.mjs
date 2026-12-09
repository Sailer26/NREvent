// Dopo `next build`: copia public/ e .next/static/ nella build standalone, così
// `node .next/standalone/server.js` serve anche immagini, CSS e JS (come nel Dockerfile).
import { cpSync, existsSync } from "node:fs";

if (existsSync(".next/standalone")) {
  cpSync("public", ".next/standalone/public", { recursive: true });
  cpSync(".next/static", ".next/standalone/.next/static", { recursive: true });
}
