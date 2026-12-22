/** Pagina ?galleria: 60 pelosetti, espressioni, crescita e vestiti. Serve a controllare il disegno. */
import { VESTITI } from "../data/negozio";
import { disegnaPelosetto, type OpzioniDisegno } from "../pet/disegno";
import { generaDNA } from "../pet/dna";
import { ESPRESSIONI } from "../sim/tipi";

export function mostraGalleria(radice: HTMLElement): void {
  document.body.classList.add("pagina-galleria");
  const da = Number(new URLSearchParams(location.search).get("da") ?? 1);
  radice.innerHTML = "";
  const griglia = (titolo: string, celle: { nota: string; seme: number; o: OpzioniDisegno }[]) => {
    const h = document.createElement("h2");
    h.textContent = titolo;
    const g = document.createElement("div");
    g.className = "galleria";
    for (const c of celle) {
      const f = document.createElement("figure");
      const cv = document.createElement("canvas");
      const px = 150 * devicePixelRatio;
      cv.width = px;
      cv.height = px * 1.1;
      const ctx = cv.getContext("2d")!;
      ctx.scale(px / 150, px / 150);
      ctx.translate(75, 148);
      disegnaPelosetto(ctx, generaDNA(c.seme), { ombra: true, ...c.o });
      const n = document.createElement("figcaption");
      n.textContent = c.nota;
      f.append(cv, n);
      g.append(f);
    }
    radice.append(h, g);
  };
  griglia("60 pelosetti", Array.from({ length: 60 }, (_, i) => {
    const d = generaDNA(da + i);
    return { nota: `${da + i} · ${d.forma}, ${d.orecchie}, ${d.testa}`, seme: da + i, o: {} };
  }));
  griglia("Espressioni", [da, da + 7, da + 13].flatMap((seme) => ESPRESSIONI.map((e) => ({ nota: e, seme, o: { espressione: e } }))));
  griglia("Crescita", [da + 2, da + 5, da + 9].flatMap((seme) => [0, 1, 2, 3].map((fase) => ({ nota: `fase ${fase + 1}`, seme, o: { fase } }))));
  griglia("Pose", [
    { nota: "braccia su", seme: da + 3, o: { espressione: "felice", posa: { braccia: [1.8, 1.8], salto: 12 } } },
    { nota: "passo", seme: da + 3, o: { posa: { passo: 0.2 } } },
    { nota: "di spalle", seme: da + 3, o: { spalle: true } },
    { nota: "specchio", seme: da + 3, o: { specchio: true } },
    { nota: "caduto", seme: da + 3, o: { espressione: "spaventato", posa: { gira: 1.4 } } },
    { nota: "parla", seme: da + 3, o: { posa: { parla: 0.8 } } },
  ]);
  griglia("Vestiti", VESTITI.flatMap((v, i) => [{ nota: v.nome, seme: da + 20 + i, o: { indossa: [v.id] } }, { nota: `${v.nome}, dietro`, seme: da + 20 + i, o: { indossa: [v.id], spalle: true } }]));
}
