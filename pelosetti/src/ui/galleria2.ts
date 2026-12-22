/** Pagina ?azioni: ogni azione in quattro istanti. Serve a controllare le animazioni. */
import { disegnaAzione } from "../pet/azioni";
import { generaDNA } from "../pet/dna";
import type { Azione, Espressione, TipoEvento } from "../sim/tipi";

const PROVE: [Azione, TipoEvento, Espressione, number][] = [
  ["studiare", "riuscita", "orgoglioso", 0], ["studiare", "disastro", "imbarazzato", 0], ["cucinare", "riuscita", "felice", 0], ["bruciare", "disastro", "spaventato", 0],
  ["costruire", "riuscita", "orgoglioso", 0], ["costruire", "disastro", "imbarazzato", 0], ["crollo", "disastro", "imbarazzato", 0], ["piantare", "riuscita", "felice", 0],
  ["piantare", "disastro", "triste", 0], ["suonare", "riuscita", "felice", 1], ["suonare", "disastro", "imbarazzato", 0], ["correre", "riuscita", "felice", 0],
  ["cadere", "disastro", "imbarazzato", 0], ["esultare", "riuscita", "orgoglioso", 0], ["salutare", "amicizia", "felice", 1], ["litigare", "litigio", "arrabbiato", 1],
  ["abbracciare", "amicizia", "felice", 1], ["regalare", "amicizia", "imbarazzato", 1], ["solo", "solitudine", "triste", 0], ["dormire", "solitudine", "assonnato", 0],
  ["lavorare", "riuscita", "orgoglioso", 0], ["lavorare", "disastro", "imbarazzato", 0], ["ballare", "amicizia", "felice", 1], ["sorpresa", "sorpresa", "felice", 0], ["parlare", "amicizia", "felice", 1],
];
export function mostraAzioni(radice: HTMLElement): void {
  document.body.classList.add("pagina-galleria");
  const g = document.createElement("div");
  g.className = "galleria";
  g.style.gridTemplateColumns = "repeat(8, 1fr)";
  PROVE.forEach(([azione, tipo, espressione, n], k) => {
    for (const t of [0.5, 1.7, 2.3, 3.8]) {
      const f = document.createElement("figure"), c = document.createElement("canvas"), d = document.createElement("figcaption");
      c.width = 280;
      c.height = 230;
      c.style.maxWidth = "none";
      const ctx = c.getContext("2d")!;
      ctx.translate(140, 215);
      disegnaAzione(ctx, { azione, tipo, espressione, io: { dna: generaDNA(k + 3), fase: 2 }, altri: n ? [{ dna: generaDNA(k + 40), fase: 1 }] : [], t, durata: 4.4, seme: k });
      d.textContent = `${azione}, ${tipo}, ${t}`;
      f.append(c, d);
      g.append(f);
    }
  });
  radice.replaceChildren(g);
}
