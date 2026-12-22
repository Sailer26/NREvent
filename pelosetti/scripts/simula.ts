import { parseArgs } from "node:util";
import { statoRelazione } from "../src/sim/relazioni";
import { problemi } from "../src/sim/limiti";
import { gioca, type Strategia } from "../src/sim/strategie";
import { ABILITA, ASSI, type Stato } from "../src/sim/tipi";
import { vincitePerRisposta } from "../src/sim/confronto";

const { values } = parseArgs({
  options: { giorni: { type: "string", default: "30" }, partite: { type: "string", default: "200" }, strategia: { type: "string", default: "casuale" }, seme: { type: "string", default: "1" } },
});
const giorni = Number(values.giorni), partite = Number(values.partite), seme0 = Number(values.seme);
if (!(giorni >= 1 && partite >= 1)) throw new Error("--giorni e --partite devono essere numeri positivi");

const media = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const quant = (a: number[], q: number) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * q)] ?? NaN;
const f = (n: number) => n.toFixed(1).padStart(6);

const foto: Record<number, Stato[]> = {};
const giorniFoto = [...new Set([1, 5, 10, 15, 20, 30, giorni].filter((g) => g <= giorni))].sort((a, b) => a - b);
const casa: number[][] = [[], [], [], [], []];
let errori = 0;
const lunghi = new Set<string>();
const t0 = performance.now();
for (let i = 0; i < partite; i++) {
  const viste = new Set<number>([0]);
  gioca(seme0 + i, giorni, values.strategia as Strategia, (s) => {
    const g = s.giorno - 1;
    for (const p of problemi(s)) {
      errori++;
      if (errori <= 10) console.error(`seme ${seme0 + i}, giorno ${g}: ${p}`);
    }
    for (const e of s.ricordi[0]!.eventi) if (e.testo.length > 95) lunghi.add(e.testo);
    if (!viste.has(s.casa.livello)) {
      viste.add(s.casa.livello);
      casa[s.casa.livello]!.push(g);
    }
    if (giorniFoto.includes(g)) (foto[g] ??= []).push(structuredClone(s));
  });
}
console.log(`\n${partite} partite di ${giorni} giorni, strategia "${values.strategia}", ${((performance.now() - t0) / 1000).toFixed(1)} s\n`);
const riga = (nome: string, v: (s: Stato) => number) => console.log(nome.padEnd(22) + giorniFoto.map((g) => f(media(foto[g]!.map(v)))).join(" "));
console.log("Media al giorno".padEnd(22) + giorniFoto.map((g) => String(g).padStart(6)).join(" "));
for (const a of ASSI) riga(`  ${a}`, (s) => s.io.carattere[a]);
for (const a of ABILITA) riga(`  liv. ${a}`, (s) => s.io.abilita[a].livello);
riga("  monete", (s) => s.monete);
riga("  reputazione", (s) => s.reputazione);
riga("  umore", (s) => s.umore.valore);
riga("  energia", (s) => s.energia);
for (const st of ["ignoto", "nemico", "antipatico", "conoscente", "amico", "migliore"] as const)
  riga(`  n. ${st}`, (s) => Object.values(s.relazioni).filter((r) => statoRelazione(r) === st).length);
riga("  opere", (s) => s.opere.length);

console.log("\nCasa            raggiunta   mediana   10%-90%");
for (let l = 1; l <= 4; l++) console.log(`  livello ${l}      ${String(Math.round((casa[l]!.length / partite) * 100)).padStart(4)}%      ${quant(casa[l]!, 0.5)}         ${quant(casa[l]!, 0.1)}-${quant(casa[l]!, 0.9)}`);
const tra36 = casa[1]!.filter((g) => g >= 3 && g <= 6).length;
console.log(`  cuccia tra il giorno 3 e il 6: ${Math.round((tra36 / partite) * 100)}%`);

const tipi: Record<string, number> = {};
let nEv = 0;
for (const s of foto[giorni]!) for (const r of s.ricordi) for (const e of r.eventi) { tipi[e.tipo] = (tipi[e.tipo] ?? 0) + 1; nEv++; }
console.log(`\nEventi al giorno: ${(nEv / partite / giorni).toFixed(1)}  ` + Object.entries(tipi).map(([k, v]) => `${k} ${Math.round((v / nEv) * 100)}%`).join(", "));

console.log("\nRisposte educative: quante volte ognuna è la migliore dopo 6 giorni (stesso caso, tre futuri)");
const v = vincitePerRisposta(Math.min(partite, 200), Math.min(giorni, 30), seme0);
for (const [id, m] of Object.entries(v)) {
  const tot = m.vittorie.reduce((a, b) => a + b, 0);
  console.log(`  ${id.padEnd(12)} ${m.vittorie.map((x) => `${Math.round((x / tot) * 100)}%`.padStart(5)).join(" ")}   (${tot} casi)`);
}
console.log(`\nValori fuori dai limiti: ${errori}`);
if (lunghi.size) console.log("Testi oltre 95 caratteri:", [...lunghi]);
process.exit(errori ? 1 : 0);
