import { readFileSync, rmSync, writeFileSync } from "node:fs";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

/** Riunisce pagina, stile e codice in un solo file che si apre con un doppio clic. */
function unFileSolo(): Plugin {
  return {
    name: "un-file-solo",
    apply: "build",
    closeBundle() {
      const da = (f: string) => readFileSync(`dist-unico/${f}`, "utf8");
      let html = da("index.html");
      html = html.replace(/<link[^>]+rel="stylesheet"[^>]+href="\.\/([^"]+)"[^>]*>/g, (_, f: string) => `<style>${da(f).replace(/<\/style/gi, "<\\/style")}</style>`);
      let codice = "";
      html = html.replace(/<script[^>]+src="\.\/([^"]+)"[^>]*><\/script>/g, (_, f: string) => ((codice = da(f)), ""));
      // Dentro un tag script queste sequenze lo chiuderebbero prima del tempo.
      codice = codice.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");
      html = html.replace("</body>", () => `<script type="module">${codice}</script></body>`);
      if (/(src|href)="\.\//.test(html) || !codice) throw new Error("pelosetti.html dipende ancora da altri file");
      writeFileSync("pelosetti.html", html);
      rmSync("dist-unico", { recursive: true });
    },
  };
}

export default defineConfig(({ mode }) => {
  const unico = mode === "unico";
  // Il server usa le stesse regole del gioco: si impacchetta in un file solo, con pg e ws a parte.
  if (mode === "server") return { build: { ssr: "server/index.ts", outDir: "dist-server", target: "node22" } };
  return {
    base: "./",
    test: { include: ["test/**/*.test.ts"] },
    plugins: unico ? [unFileSolo()] : [],
    build: {
      outDir: unico ? "dist-unico" : "dist",
      target: "es2022",
      chunkSizeWarningLimit: 4000,
      ...(unico && { assetsInlineLimit: 1e8, cssCodeSplit: false, modulePreload: false, rolldownOptions: { output: { codeSplitting: false } } }),
    },
  };
});
