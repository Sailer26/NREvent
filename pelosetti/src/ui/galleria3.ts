/** ?fotogrammi: alcuni istanti di più video, per controllarli a occhio. */
import { rispondi, scegliObiettivo, giornoDopo } from "../sim/giornata";
import { nuovaPartita } from "../sim/partita";
import { Film } from "../video/film";
import { h } from "./dom";

export async function mostraFotogrammi(radice: HTMLElement, da: number) {
  document.body.className = "pagina-galleria";
  await document.fonts.load('800 60px "Grandstander Variable"');
  for (let n = da; n < da + 3; n++) {
    const s = nuovaPartita(n, n % 3);
    for (let g = 0; g < n % 5; g++) { scegliObiettivo(s, g % 3); rispondi(s, 0); giornoDopo(s); }
    scegliObiettivo(s, n % 3);
    rispondi(s, 1);
    const f = new Film(s.ricordi[0]!);
    const tempi = f.copione.quadri.flatMap((q) => (q.tipo === "apertura" ? [0, 0.9] : q.tipo === "scena" ? [q.t0 + 0.15, q.t0 + 2.4] : [q.t0 + 1.8]));
    radice.append(h("div", { style: "display:flex;gap:6px;margin-bottom:8px" }, tempi.map((t) => {
      const cv = h("canvas", { width: 360, height: 640, style: "width:180px;height:320px" });
      f.disegna(cv.getContext("2d")!, t, 360);
      return cv;
    })));
  }
}
