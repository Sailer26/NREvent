/** Suoni e musica della città, sintetizzati sul momento. */
export type Suono = "tocco" | "crepa" | "nascita" | "si" | "no" | "monete" | "evento" | "sera" | "posa" | "costruisci";

let ac: AudioContext | null = null;
let effetti = true, musica = true, zitto = false;
let sottofondo: { ferma: () => void } | null = null;

/** L'audio nasce al primo tocco: prima il browser non lo permette. */
export function contesto(): AudioContext | null {
  try {
    ac ??= new AudioContext();
    if (ac.state === "suspended") void ac.resume();
    return ac;
  } catch {
    return null;
  }
}

function nota(c: AudioContext, f: number, t: number, d: number, v: number, o: OscillatorType = "triangle", verso?: number) {
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = o;
  osc.frequency.setValueAtTime(f, t);
  if (verso) osc.frequency.exponentialRampToValueAtTime(verso, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  osc.connect(g).connect(c.destination);
  osc.start(t);
  osc.stop(t + d + 0.02);
}

const RICETTE: Record<Suono, [f: number, dopo: number, durata: number, volume: number, onda?: OscillatorType, verso?: number][]> = {
  tocco: [[520, 0, 0.07, 0.08]],
  crepa: [[900, 0, 0.05, 0.12, "square", 240], [500, 0.06, 0.05, 0.1, "square", 160]],
  nascita: [[523, 0, 0.2, 0.12], [659, 0.12, 0.2, 0.12], [784, 0.24, 0.2, 0.12], [1047, 0.36, 0.5, 0.14]],
  si: [[587, 0, 0.1, 0.1], [784, 0.08, 0.18, 0.1]],
  no: [[330, 0, 0.12, 0.1], [262, 0.1, 0.2, 0.1]],
  monete: [[1175, 0, 0.08, 0.08, "square"], [1568, 0.07, 0.22, 0.07, "square"]],
  evento: [[660, 0, 0.08, 0.07], [880, 0.07, 0.12, 0.07]],
  sera: [[523, 0, 0.3, 0.09, "sine"], [392, 0.2, 0.3, 0.09, "sine"], [330, 0.4, 0.6, 0.09, "sine"]],
  posa: [[180, 0, 0.09, 0.2, "sine", 90]],
  costruisci: [[200, 0, 0.08, 0.2, "sine", 90], [220, 0.18, 0.08, 0.2, "sine", 100], [523, 0.4, 0.15, 0.11], [784, 0.52, 0.4, 0.11]],
};

export function suona(s: Suono): void {
  if (!effetti || zitto) return;
  const c = contesto();
  if (!c) return;
  for (const [f, dopo, d, v, o, verso] of RICETTE[s]) nota(c, f, c.currentTime + dopo, d, v, o, verso);
}

/** Un motivetto lento e sommesso: poche note su quattro accordi. */
function avviaMusica() {
  const c = contesto();
  if (!c || sottofondo) return;
  const ACCORDI = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]], SOPRA = [523, 587, 659, 784, 880];
  let battuta = 0, prossima = c.currentTime + 0.1;
  const timer = setInterval(() => {
    if (c.state !== "running") return;
    if (prossima < c.currentTime) prossima = c.currentTime + 0.1;
    while (prossima < c.currentTime + 1.2) {
      const a = ACCORDI[Math.floor(battuta / 4) % 4]!;
      if (battuta % 4 === 0) nota(c, a[0]! / 2, prossima, 1.6, 0.045, "sine");
      nota(c, a[battuta % 3]!, prossima, 0.5, 0.018);
      if (Math.random() < 0.42) nota(c, SOPRA[Math.floor(Math.random() * 5)]!, prossima, 0.6, 0.022, "sine");
      battuta++;
      prossima += 0.42;
    }
  }, 300);
  sottofondo = { ferma: () => clearInterval(timer) };
}

function regola() {
  const vuole = musica && !zitto && ac && !document.hidden;
  if (vuole) avviaMusica();
  else {
    sottofondo?.ferma();
    sottofondo = null;
  }
}

export function impostaAudio(o: { effetti: boolean; musica: boolean }) {
  ({ effetti, musica } = o);
  regola();
}
/** Mentre si guarda un video la città tace. */
export function silenzia(v: boolean) {
  zitto = v;
  regola();
}
export function ascoltaPrimoTocco() {
  const via = () => {
    contesto();
    regola();
    removeEventListener("pointerdown", via);
    removeEventListener("keydown", via);
  };
  addEventListener("pointerdown", via);
  addEventListener("keydown", via);
  document.addEventListener("visibilitychange", regola);
}
