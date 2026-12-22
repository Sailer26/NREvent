/** Musica ed effetti del video, sintetizzati. Il risultato dipende solo dal giorno. */
import { hash, rng, scegli } from "../sim/rng";
import type { Azione, Ricordo } from "../sim/tipi";
import type { Copione } from "./regia";

export const FREQUENZA = 48000;
type Nota = { t: number; f: number; d: number; v: number; o: OscillatorType; scivola?: number };

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const MAGGIORE = [0, 2, 4, 7, 9], MINORE = [0, 3, 5, 7, 10];

function partitura(r: Ricordo, c: Copione, musica: boolean, effetti: boolean): { note: Nota[]; colpi: { t: number; v: number; f: number; d: number }[] } {
  const g = rng(r.seme, "musica");
  const note: Nota[] = [], colpi: { t: number; v: number; f: number; d: number }[] = [];
  if (musica) {
    const triste = r.eventi.filter((e) => ["triste", "arrabbiato", "spaventato"].includes(e.espressione)).length > r.eventi.length / 2;
    const scala = triste ? MINORE : MAGGIORE, base = scegli(g, [57, 60, 62, 65]);
    const passo = 60 / (triste ? 100 : 118) / 2;
    // Due frasi da otto crome che si alternano: orecchiabili, senza ripetersi sempre uguali.
    const frase = () => {
      let n = Math.floor(g() * 5);
      return Array.from({ length: 8 }, (_, i) => {
        n = Math.max(0, Math.min(9, n + scegli(g, [-2, -1, -1, 0, 1, 1, 2])));
        return i % 2 === 0 || g() < 0.55 ? n : null;
      });
    };
    const A = frase(), B = frase(), giro = triste ? [0, -4, 3, -2] : [0, -3, 5, 7];
    const quanti = Math.floor((c.durata - 0.7) / passo);
    for (let i = 0; i < quanti; i++) {
      const battuta = Math.floor(i / 8), k = i % 8, t = i * passo;
      const n = (battuta % 4 === 2 ? B : A)[k];
      if (n !== null && n !== undefined) note.push({ t, f: hz(base + 12 + scala[n % 5]! + 12 * Math.floor(n / 5)), d: 0.32, v: 0.15, o: "triangle" });
      const acc = giro[battuta % 4]!;
      if (k % 4 === 0) note.push({ t, f: hz(base - 12 + acc), d: 0.42, v: 0.26, o: "sine" });
      if (k % 4 === 2) for (const x of triste ? [0, 3, 7] : [0, 4, 7]) note.push({ t, f: hz(base + acc + x), d: 0.16, v: 0.05, o: "triangle" });
      colpi.push({ t, v: k % 2 ? 0.05 : 0.022, f: 7000, d: 0.04 });
      if (k === 4) colpi.push({ t, v: 0.12, f: 1500, d: 0.09 });
    }
    for (const [i, x] of (triste ? [0, 3, 7] : [0, 4, 7, 12]).entries()) note.push({ t: c.durata - 0.7 + i * 0.05, f: hz(base + 12 + x), d: 0.6, v: 0.11, o: "triangle" });
  }
  if (effetti) for (const q of c.quadri) {
    colpi.push({ t: Math.max(0, q.t0 - 0.02), v: 0.1, f: 2600, d: 0.22 });
    if (q.tipo === "apertura") for (const [i, m] of [72, 76, 79].entries()) note.push({ t: 0.05 + i * 0.07, f: hz(m), d: 0.2, v: 0.14, o: "square" });
    else if (q.tipo === "scena") effetto(q.evento.azione, q.t0, q.t1, note, colpi, hash(q.evento.id, r.seme));
    else voce(note, q.t0 + 0.25, 7, r.attori[0]!.dna.seme);
    if (q.tipo === "scena" && !q.zitto) voce(note, q.t0 + 1.5, 4, r.attori[0]!.dna.seme);
  }
  return { note, colpi };
}

/** La voce del pelosetto: versetti, più acuti o più gravi a seconda di chi è. */
function voce(note: Nota[], t: number, n: number, seme: number) {
  const b = 300 + (seme % 260);
  for (let i = 0; i < n; i++) note.push({ t: t + i * 0.11, f: b * (1 + ((hash(seme, i) % 50) - 20) / 100), d: 0.09, v: 0.13, o: "sawtooth", scivola: b * 1.25 });
}

function effetto(a: Azione, t0: number, t1: number, note: Nota[], colpi: { t: number; v: number; f: number; d: number }[], seme: number) {
  const n = (t: number, m: number, d = 0.18, v = 0.13, o: OscillatorType = "triangle", scivola?: number) => note.push({ t: t0 + t, f: hz(m), d, v, o, scivola });
  const c = (t: number, f: number, v = 0.25, d = 0.08) => colpi.push({ t: t0 + t, v, f, d });
  switch (a) {
    case "esultare": case "ballare": [72, 76, 79, 84].forEach((m, i) => n(0.4 + i * 0.09, m, 0.22, 0.15, "square")); break;
    case "costruire": case "lavorare": for (let i = 0; i < 6; i++) c(0.4 + i * 0.45, i % 2 ? 900 : 1300, 0.3); break;
    case "crollo": case "cadere": n(0.6, 74, 0.6, 0.16, "sine", hz(45)); c(1.25, 160, 0.7, 0.35); c(1.4, 500, 0.35, 0.2); break;
    case "bruciare": for (let i = 0; i < 14; i++) c(0.3 + i * 0.16 + (seme % 5) * 0.01, 3000 + ((seme >> i) % 7) * 400, 0.12, 0.05); n(1, 58, 0.8, 0.12, "sawtooth", hz(46)); break;
    case "cucinare": for (let i = 0; i < 8; i++) n(0.3 + i * 0.3, 60 + ((seme >> i) % 8), 0.07, 0.12, "sine", hz(74)); break;
    case "litigare": for (let i = 0; i < 5; i++) n(0.35 + i * 0.42, i % 2 ? 50 : 63, 0.2, 0.11, "sawtooth", hz(i % 2 ? 46 : 58)); break;
    case "abbracciare": case "regalare": [76, 79, 83].forEach((m, i) => n(0.7 + i * 0.16, m, 0.5, 0.1, "sine")); break;
    case "salutare": case "parlare": for (let i = 0; i < 4; i++) n(0.4 + i * 0.25, 64 + ((seme >> i) % 9), 0.1, 0.1, "square"); break;
    case "correre": for (let i = 0; i < 12; i++) c(0.2 + i * 0.17, 420, 0.22, 0.05); break;
    case "suonare": for (let i = 0; i < 7; i++) n(0.3 + i * 0.28, [67, 69, 71, 74][(seme >> i) % 4]!, 0.26, 0.14, "square"); break;
    case "solo": case "dormire": n(0.5, 64, 0.5, 0.11, "sine", hz(60)); n(1.2, 60, 0.7, 0.11, "sine", hz(55)); break;
    case "sorpresa": n(0.3, 60, 0.35, 0.15, "square", hz(84)); c(0.7, 5000, 0.18, 0.2); break;
    case "piantare": for (let i = 0; i < 4; i++) { c(0.4 + i * 0.5, 350, 0.3, 0.09); n(0.55 + i * 0.5, 72 + i * 2, 0.1, 0.09, "sine"); } break;
    case "studiare": for (let i = 0; i < 3; i++) c(0.5 + i * 0.8, 3800, 0.13, 0.12); n(Math.min(2.2, t1 - t0 - 0.8), 84, 0.3, 0.12, "sine"); break;
  }
}

/** Il sonoro completo come buffer: lo stesso per il lettore e per il file. */
export async function sonoro(r: Ricordo, c: Copione, musica = true, effetti = true): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(c.durata * FREQUENZA), FREQUENZA);
  const uscita = ctx.createDynamicsCompressor();
  uscita.threshold.value = -14;
  const forte = ctx.createGain();
  forte.gain.value = 1.35;
  uscita.connect(forte).connect(ctx.destination);
  const { note, colpi } = partitura(r, c, musica, effetti);
  for (const n of note) {
    if (n.t >= c.durata) continue;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = n.o;
    o.frequency.setValueAtTime(n.f, n.t);
    if (n.scivola) o.frequency.exponentialRampToValueAtTime(n.scivola, n.t + n.d);
    g.gain.setValueAtTime(0.0001, n.t);
    g.gain.exponentialRampToValueAtTime(n.v, n.t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, n.t + n.d);
    let fine: AudioNode = o;
    if (n.o === "square" || n.o === "sawtooth") {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 1900;
      fine = o.connect(f);
    }
    fine.connect(g).connect(uscita);
    o.start(n.t);
    o.stop(n.t + n.d + 0.02);
  }
  // Un secondo di rumore, sempre lo stesso.
  const rumore = ctx.createBuffer(1, FREQUENZA, FREQUENZA), dati = rumore.getChannelData(0), x = rng(r.seme, "rumore");
  for (let i = 0; i < dati.length; i++) dati[i] = x() * 2 - 1;
  for (const k of colpi) {
    if (k.t >= c.durata) continue;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = rumore;
    f.type = "bandpass";
    f.frequency.value = k.f;
    f.Q.value = 1.2;
    g.gain.setValueAtTime(k.v, k.t);
    g.gain.exponentialRampToValueAtTime(0.0001, k.t + k.d);
    s.connect(f).connect(g).connect(uscita);
    s.start(k.t, 0, k.d + 0.02);
  }
  return ctx.startRendering();
}
