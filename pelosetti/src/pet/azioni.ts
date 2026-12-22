/**
 * Le azioni recitate: la stessa scena in città e nel minivideo.
 * Origine a terra al centro, unità del pelosetto (un adulto è alto circa 100).
 */
import { hash } from "../sim/rng";
import type { Azione, Espressione, TipoEvento } from "../sim/tipi";
import { disegnaPelosetto, misure, TAGLIA, type Ctx, type Posa } from "./disegno";
import type { DNA } from "./dna";

export interface AttoreInScena {
  dna: DNA;
  fase: number;
  indossa?: readonly string[];
}
export interface Azioneinscena {
  azione: Azione;
  tipo: TipoEvento;
  espressione: Espressione;
  io: AttoreInScena;
  altri: AttoreInScena[];
  /** Secondi dall'inizio e durata totale. */
  t: number;
  durata: number;
  seme: number;
}

const LINEA = "#3b1f33";
const freno = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const tratto = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const caso = (seme: number, i: number) => (hash(seme, i) % 1000) / 1000;

function forma(ctx: Ctx, colore: string, linea: string | null = LINEA, w = 2) {
  ctx.fillStyle = colore;
  ctx.fill();
  if (linea) {
    ctx.strokeStyle = linea;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}
const cerchio = (ctx: Ctx, x: number, y: number, r: number, ry = r) => {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, r), Math.max(0.1, ry), 0, 0, Math.PI * 2);
};
const rett = (ctx: Ctx, x: number, y: number, w: number, a: number, r = 3) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, a, r);
};
const poli = (ctx: Ctx, ...p: [number, number][]) => {
  ctx.beginPath();
  p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
};

export function stella(ctx: Ctx, x: number, y: number, r: number, gira = 0, colore = "#ffc53d", linea: string | null = "#a3650b") {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const q = i % 2 ? r * 0.46 : r, a = gira + (i / 10) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
  forma(ctx, colore, linea, Math.max(1, r * 0.14));
}
export function cuore(ctx: Ctx, x: number, y: number, r: number, colore = "#e5484d") {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.9, y - r * 0.3, x - r * 0.9, y - r * 1.3, x, y - r * 0.4);
  ctx.bezierCurveTo(x + r * 0.9, y - r * 1.3, x + r * 1.9, y - r * 0.3, x, y + r);
  forma(ctx, colore, "#8c1d2c", Math.max(1, r * 0.14));
}
function nota(ctx: Ctx, x: number, y: number, r: number, colore: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.15);
  ctx.strokeStyle = colore;
  ctx.fillStyle = colore;
  ctx.lineWidth = r * 0.42;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(r * 0.75, 0);
  ctx.lineTo(r * 0.75, -r * 2.8);
  ctx.quadraticCurveTo(r * 1.9, -r * 2.4, r * 1.7, -r * 1.3);
  ctx.stroke();
  cerchio(ctx, 0, 0, r, r * 0.76);
  ctx.fill();
  ctx.restore();
}
function sbuffo(ctx: Ctx, x: number, y: number, r: number, colore: string, a = 1) {
  ctx.save();
  ctx.globalAlpha *= Math.max(0, a);
  ctx.fillStyle = colore;
  for (const [dx, dy, k] of [[0, 0, 1], [-0.75, 0.2, 0.68], [0.78, 0.15, 0.72], [-0.3, -0.6, 0.7], [0.42, -0.55, 0.62]] as const) {
    cerchio(ctx, x + dx * r, y + dy * r, r * k);
    ctx.fill();
  }
  ctx.restore();
}

/** Particelle che salgono in continuazione: vapore, fumo, note, cuori. */
function salgono(t: number, n: number, ciclo: number, f: (k: number, i: number) => void) {
  for (let i = 0; i < n; i++) {
    const q = t / ciclo + i / n;
    if (q >= 1 || i === 0 || t > (ciclo * i) / n * 0.6) f(q % 1, i);
  }
}
const coriandoli = (ctx: Ctx, t: number, seme: number, cx = 0) => {
  if (t < 0) return;
  for (let i = 0; i < 22; i++) {
    const vx = (caso(seme, i) - 0.5) * 230, vy = 150 + caso(seme, i + 40) * 130;
    const x = cx + vx * t, y = -80 - vy * t + 170 * t * t;
    if (y > 4 || t > 2.6) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 5 + i);
    ctx.fillStyle = ["#e4572e", "#ffc53d", "#17766f", "#d6619a", "#5b83d6"][i % 5]!;
    ctx.fillRect(-3.5, -2, 7, 4 * Math.abs(Math.cos(t * 6 + i)) + 1);
    ctx.restore();
  }
};
const stelline = (ctx: Ctx, x: number, y: number, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * 3.4 + (i / 4) * Math.PI * 2;
    stella(ctx, x + Math.cos(a) * 30, y + Math.sin(a) * 9, 6.5 + Math.sin(a) * 1.5, a);
  }
};
function esclama(ctx: Ctx, x: number, y: number, k: number, segno: "!" | "?" = "!") {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.beginPath();
  if (segno === "!") {
    ctx.moveTo(-5, -30);
    ctx.lineTo(5, -30);
    ctx.lineTo(2.6, -9);
    ctx.lineTo(-2.6, -9);
    ctx.closePath();
  } else {
    ctx.font = "800 34px 'Grandstander Variable', sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#e4572e";
    ctx.fillText("?", 0, 0);
  }
  if (segno === "!") {
    forma(ctx, "#e4572e", "#fff6e2", 2.5);
    cerchio(ctx, 0, -1, 4);
    forma(ctx, "#e4572e", "#fff6e2", 2.5);
  }
  ctx.restore();
}

/** Muove la bocca a sillabe. */
const parla = (t: number, si: boolean) => (si ? Math.abs(Math.sin(t * 9)) * (Math.sin(t * 2.3) > -0.6 ? 1 : 0) : 0);

export function disegnaAzione(ctx: Ctx, s: Azioneinscena): void {
  const { t, durata, tipo, seme } = s;
  const male = tipo === "disastro";
  // A metà scena arriva l'esito: prima si prova, poi si reagisce.
  const svolta = Math.min(1.9, durata * 0.42);
  const dopo = t - svolta;
  const io = (x: number, posa: Posa, e: Espressione = dopo > 0 ? s.espressione : "neutro", extra: { specchio?: boolean; spalle?: boolean } = {}) => pet(s.io, x, posa, e, extra);
  const pet = (a: AttoreInScena, x: number, posa: Posa, e: Espressione, extra: { specchio?: boolean; spalle?: boolean } = {}, y = 0) => {
    ctx.save();
    ctx.translate(x, y);
    const c = (t + (a === s.io ? 0 : 1.3)) % 3.1;
    disegnaPelosetto(ctx, a.dna, { fase: a.fase, indossa: a.indossa ?? [], espressione: e, ombra: true, ...extra, posa: { t: t + (a === s.io ? 0 : 5), palpebre: c > 2.96 ? 1 : 0, ...posa } });
    ctx.restore();
  };
  const alto = (a: AttoreInScena) => {
    const m = misure(a.dna, a.fase);
    return (m.H + m.gambe) * TAGLIA[a.fase]!;
  };
  const kIo = TAGLIA[s.io.fase]!;
  const altro = s.altri[0];
  const eAltro: Espressione = tipo === "litigio" ? "arrabbiato" : male ? "imbarazzato" : "felice";
  const salta = (q: number, h = 16) => Math.max(0, Math.sin(q * 6.5)) * h;
  // Il compagno, quando c'è ma l'azione è di uno solo, guarda da destra.
  const spettatore = (x = 92) => {
    if (altro) pet(altro, x, { guarda: [-0.7, 0.1], braccia: tipo === "riuscita" && dopo > 0 ? [1.6, 1.6] : [0.15, 0.15], salto: tipo === "amicizia" && dopo > 0 ? salta(dopo, 9) : 0 }, dopo > 0 ? eAltro : "neutro", { specchio: true });
  };

  switch (s.azione) {
    case "studiare": {
      spettatore(100);
      io(0, { guarda: dopo > 0 ? [0, 0] : [Math.sin(t * 2) * 0.6, 0.9], braccia: dopo > 0 && !male ? [1.5, 1.5] : [0.55, 0.55], salto: dopo > 0 && !male ? salta(dopo, 9) : 0 });
      const y = -24 * kIo;
      rett(ctx, -46, y, 92, 7, 3);
      forma(ctx, "#c98a4f");
      for (const x of [-40, 33]) {
        rett(ctx, x, y + 7, 7, -y - 7, 2);
        forma(ctx, "#a96c38");
      }
      ctx.save();
      ctx.translate(0, y);
      for (const k of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.quadraticCurveTo(k * 12, -11, k * 26, -5);
        ctx.lineTo(k * 26, -1);
        ctx.quadraticCurveTo(k * 12, -6, 0, 1);
        ctx.closePath();
        forma(ctx, "#fffaf0", LINEA, 1.6);
      }
      const p = (t * 0.8) % 1;
      if (dopo < 0) {
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.quadraticCurveTo(12 - p * 24, -16, 25 - p * 50, -9);
        ctx.strokeStyle = LINEA;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
      if (dopo > 0) {
        if (male) for (let i = 0; i < 6; i++) {
          const q = freno(dopo / 0.8), a = -0.4 - (i / 5) * 2.4;
          cerchio(ctx, Math.cos(a) * 52 * q, y - 10 + Math.sin(a) * 38 * q + dopo * 7, 4 + (i % 3) * 2.4);
          forma(ctx, "#38549c", null);
        } else coriandoli(ctx, dopo, seme);
      } else salgono(t, 3, 2.4, (k, i) => {
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = LINEA;
        ctx.font = "800 17px 'Grandstander Variable', sans-serif";
        ctx.fillText(["2+2", "A b", "?"][i]!, 32 + i * 9, -66 * kIo - k * 40);
        ctx.globalAlpha = 1;
      });
      break;
    }
    case "cucinare":
    case "bruciare": {
      const brucia = s.azione === "bruciare";
      spettatore(-98);
      const paura = brucia && dopo > 0;
      io(-34, { braccia: paura ? [1.7, 1.7] : dopo > 0 && !male ? [1.6, 1.3] : [0.2, 0.95 + Math.sin(t * 7) * 0.16], guarda: [0.9, 0.4], salto: dopo > 0 && !male ? salta(dopo, 10) : 0, inclina: paura ? Math.sin(t * 26) * 0.025 : 0 }, paura ? (dopo > 1.5 ? "imbarazzato" : "spaventato") : undefined);
      ctx.save();
      ctx.translate(42, 0);
      rett(ctx, -27, -27, 54, 27, 5);
      forma(ctx, "#8a95a5");
      rett(ctx, -18, -20, 36, 14, 4);
      forma(ctx, paura || !brucia ? "#ffb23d" : "#ffcf6b");
      const scuote = dopo > 0 && male ? Math.sin(t * 40) * 1.8 : Math.sin(t * 12) * 0.5;
      ctx.translate(scuote, 0);
      if (paura) for (let i = 0; i < 5; i++) {
        const f = 17 + Math.sin(t * 15 + i * 2) * 6, x = -18 + i * 9;
        ctx.beginPath();
        ctx.moveTo(x - 6, -50);
        ctx.quadraticCurveTo(x - 6, -50 - f * 0.6, x, -50 - f);
        ctx.quadraticCurveTo(x + 7, -50 - f * 0.5, x + 6, -50);
        forma(ctx, i % 2 ? "#ffc53d" : "#f0612b", null);
      }
      poli(ctx, [-24, -52], [24, -52], [20, -27], [-20, -27]);
      forma(ctx, paura ? "#4b3b45" : "#d9483b");
      rett(ctx, -28, -55, 56, 6, 3);
      forma(ctx, paura ? "#62505b" : "#ee7a6c");
      if (paura) salgono(dopo, 7, 1.7, (k, i) => sbuffo(ctx, Math.sin(i * 2 + t) * 12, -64 - k * 74, 8 + k * 17, "#4a3c46", 0.75 * (1 - k)));
      else salgono(t, 4, 1.8, (k, i) => sbuffo(ctx, (i - 1.5) * 8, -60 - k * 34, 4 + k * 6, male && dopo > 0 ? "#9a78b8" : "#ffffff", 0.75 * (1 - k)));
      ctx.restore();
      if (!male && dopo > 0) coriandoli(ctx, dopo, seme);
      break;
    }
    case "costruire": {
      spettatore(-100);
      const batte = dopo < 0 ? Math.abs(Math.sin(t * 6)) : 0;
      io(-30, { braccia: dopo > 0 && !male ? [1.6, 1.6] : [0.3, 1.5 - batte * 0.95], guarda: [0.9, 0.7], salto: dopo > 0 && !male ? salta(dopo, 12) : 0 });
      ctx.save();
      ctx.translate(44, 0);
      const pende = male && dopo > 0 ? Math.min(0.5, dopo * 0.9) : 0;
      ctx.rotate(pende);
      for (const [x, k] of [[-20, -0.12], [16, 0.12]] as const) {
        ctx.save();
        ctx.translate(x, -36);
        ctx.rotate(k);
        rett(ctx, -3, 0, 7, 36, 2);
        forma(ctx, "#b87a45");
        ctx.restore();
      }
      rett(ctx, -28, -43, 56, 9, 4);
      forma(ctx, "#dda15e");
      ctx.restore();
      if (dopo < 0) {
        // Martello
        ctx.save();
        ctx.translate(6, -44 * kIo - 18 + batte * 16);
        ctx.rotate(0.9 - (1 - batte) * 1.5);
        rett(ctx, -2.5, -26, 5, 28, 2);
        forma(ctx, "#c98a4f", LINEA, 1.6);
        rett(ctx, -11, -34, 22, 11, 3);
        forma(ctx, "#8a95a5", LINEA, 1.8);
        ctx.restore();
        if (batte > 0.85) for (const k of [-1, 0, 1]) stella(ctx, 40 + k * 15, -56 - (k ? 0 : 9), 4.5);
      } else if (male) for (let i = 0; i < 4; i++) {
        // Le viti avanzate
        const q = freno(dopo / 0.6);
        cerchio(ctx, 44 + (i - 1.5) * 22 * q, -46 + 46 * q - Math.sin(q * 3.14) * 34, 3);
        forma(ctx, "#8a95a5", LINEA, 1.3);
      } else coriandoli(ctx, dopo, seme);
      break;
    }
    case "crollo": {
      const cade = tratto(t, svolta - 0.2, svolta + 0.35) ** 2;
      const finito = dopo > 0.35;
      spettatore(-104);
      if (!finito) {
        io(-26, { braccia: t > svolta - 0.5 ? [1.6, 1.6] : [0.2, 0.9], guarda: [0.7, -0.6] }, t > svolta - 0.5 ? "spaventato" : "felice");
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-120, -260, 240, 258);
        ctx.clip();
        pet(s.io, 0, { guarda: [0, 0], braccia: [1.5, 1.5] }, dopo > 1.5 ? s.espressione : "spaventato", {}, 26 * kIo);
        ctx.restore();
      }
      const casse = [[34, 0, 0], [62, 0, 1], [48, 1, 2], [34, 2, 3], [60, 2, 4], [47, 3, 0]] as const;
      const colori = ["#e2a552", "#d9614a", "#4e9b93", "#e8c15a", "#a96bb0"];
      casse.forEach(([x, r, c], i) => {
        const dx = (caso(seme, i) - 0.5) * 120 - 38, giu = freno(cade);
        const X = x + (dx - (x - 48) * 0.4) * giu, Y = -r * 25 * (1 - giu) - (finito ? (i % 2) * 14 : 0) - Math.sin(cade * 3.14) * 18;
        ctx.save();
        ctx.translate(X + (t > svolta - 0.6 && !cade ? Math.sin(t * 30) * (r + 1) * 0.8 : 0), Y);
        ctx.rotate((caso(seme, i + 9) - 0.5) * 2.2 * giu);
        rett(ctx, -13, -25, 26, 25, 3);
        forma(ctx, colori[c]!);
        ctx.fillStyle = "rgba(255,255,255,.4)";
        ctx.fillRect(-4, -24, 8, 9);
        ctx.restore();
      });
      if (dopo > 0.1 && dopo < 1.5) for (let i = 0; i < 6; i++) sbuffo(ctx, (i - 2.5) * 34 * freno(dopo), -8 - (i % 2) * 14 - dopo * 12, 15 + dopo * 9, "#e9d9bb", 0.85 - dopo * 0.6);
      if (finito) stelline(ctx, 0, -alto(s.io) + 12, t);
      break;
    }
    case "piantare": {
      spettatore(-100);
      const cresce = male ? 0.35 : 0.2 + freno(t / (svolta + 0.8)) * 0.95;
      io(-32, { braccia: dopo > 0 && !male ? [1.5, 1.5] : [0.2, 1], guarda: [0.9, 0.7], salto: dopo > 0 && !male ? salta(dopo, 9) : 0 });
      cerchio(ctx, 46, -1, 28, 8);
      forma(ctx, "#8a5a3c");
      ctx.save();
      ctx.translate(46, -5);
      ctx.rotate(male && dopo > 0 ? Math.min(1.1, dopo * 0.8) : Math.sin(t * 2) * 0.05);
      ctx.scale(cresce, cresce);
      ctx.strokeStyle = "#3f7a3a";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.quadraticCurveTo(4, -24, 0, -46);
      ctx.stroke();
      for (const [k, y] of [[-1, -16], [1, -26]] as const) {
        ctx.beginPath();
        ctx.moveTo(1, y);
        ctx.quadraticCurveTo(k * 12, y - 15, k * 25, y - 7);
        ctx.quadraticCurveTo(k * 13, y + 4, 1, y);
        forma(ctx, male && dopo > 0 ? "#a9a04a" : "#76b852", "#2f5d2a", 2);
      }
      if (!male) {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 6.283;
          cerchio(ctx, Math.cos(a) * 12, -52 + Math.sin(a) * 12, 6);
          forma(ctx, "#ffc53d", "#a3650b", 1.4);
        }
        cerchio(ctx, 0, -52, 8.5);
        forma(ctx, "#8a4b2a", LINEA, 1.6);
      }
      ctx.restore();
      if (dopo < 0.2) {
        ctx.save();
        ctx.translate(12, -48 * kIo - 12);
        ctx.rotate(0.35);
        rett(ctx, -12, -10, 22, 19, 4);
        forma(ctx, "#4e9b93");
        poli(ctx, [9, -2], [27, -12], [29, -7], [9, 6]);
        forma(ctx, "#4e9b93");
        ctx.restore();
        ctx.fillStyle = "#6fc0ea";
        for (let i = 0; i < 6; i++) {
          const k = (t * 2 + i / 6) % 1;
          cerchio(ctx, 38 + i * 2.5, -46 * kIo - 6 + k * 46 * kIo, 2, 3.2);
          ctx.fill();
        }
      } else if (!male) coriandoli(ctx, dopo, seme, 30);
      break;
    }
    case "suonare": {
      spettatore(100);
      const b = Math.abs(Math.sin(t * 6.3));
      io(0, { inclina: Math.sin(t * 3.1) * 0.07, braccia: [0.7 + b * 0.35, 1.05 - b * 0.35], parla: parla(t, dopo < 0 || !male), salto: b * 3 });
      ctx.save();
      ctx.translate(0, -25 * kIo);
      ctx.rotate(-0.42 + Math.sin(t * 3.1) * 0.07);
      ctx.scale(kIo, kIo);
      rett(ctx, 12, -4, 47, 8, 3);
      forma(ctx, "#8a5130");
      rett(ctx, 56, -6.5, 12, 13, 3);
      forma(ctx, "#6a3b22");
      cerchio(ctx, -13, 0, 17, 16);
      forma(ctx, "#e08a3c");
      cerchio(ctx, 9, 0, 13, 12);
      forma(ctx, "#e08a3c");
      cerchio(ctx, 5, 0, 5.4);
      forma(ctx, "#5e2f1c", null);
      ctx.strokeStyle = "#fff3da";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const y of [-1.8, 0, 1.8]) {
        ctx.moveTo(-18, y);
        ctx.lineTo(60, y);
      }
      ctx.stroke();
      ctx.restore();
      salgono(t, 6, 2.1, (k, i) => {
        ctx.save();
        ctx.globalAlpha = 1 - k;
        const lato = i % 2 ? 1 : -1;
        nota(ctx, lato * (44 + k * 34) + Math.sin(k * 9) * 6, -alto(s.io) * 0.7 - k * 62, 6.5, male && dopo > 0 ? "#6d5a68" : ["#e4572e", "#17766f", "#b03a7a"][i % 3]!);
        ctx.restore();
      });
      if (male && dopo > 0) for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = LINEA;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const x = -62 + i * 62, y = -alto(s.io) - 26 + (i % 2) * 14;
        ctx.moveTo(x - 9, y - 9); ctx.lineTo(x + 1, y - 2); ctx.lineTo(x - 3, y + 2); ctx.lineTo(x + 9, y + 11);
        ctx.stroke();
      } else if (dopo > 0) coriandoli(ctx, dopo, seme);
      break;
    }
    case "correre": {
      spettatore(-104);
      const arrivo = dopo > 0;
      const x = arrivo ? 0 : -46 + (t / svolta) * 46;
      if (!arrivo) {
        ctx.strokeStyle = "rgba(255, 252, 240, .9)";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        for (let i = 0; i < 4; i++) {
          const y = -14 - i * 19, l = 18 + ((i * 13) % 22), q = (t * 3 + i * 0.3) % 1;
          ctx.beginPath();
          ctx.moveTo(x - 46 - q * 24, y);
          ctx.lineTo(x - 46 - q * 24 - l, y);
          ctx.stroke();
        }
        sbuffo(ctx, x - 34, -5, 7 + Math.sin(t * 20) * 2, "#efe0c0", 0.9);
      }
      io(x, arrivo ? { braccia: male ? [0.2, 0.2] : [1.6, 1.6], salto: male ? 0 : salta(dopo, 15), inclina: male ? Math.sin(dopo * 5) * 0.04 : 0 } : { passo: (t * 2.6) % 1, inclina: 0.13, braccia: [0.6 + Math.sin(t * 16) * 0.5, 0.6 - Math.sin(t * 16) * 0.5] }, arrivo ? s.espressione : "felice");
      if (tipo === "riuscita" && arrivo) coriandoli(ctx, dopo, seme);
      break;
    }
    case "cadere": {
      spettatore(-108);
      const vola = tratto(t, svolta - 0.55, svolta + 0.15);
      const terra = vola >= 1;
      if (!vola) {
        cerchio(ctx, 34, -3, 1, 1);
        ctx.beginPath();
        ctx.moveTo(18, -2);
        ctx.quadraticCurveTo(26, -14, 34, -13);
        ctx.quadraticCurveTo(42, -14, 50, -2);
        ctx.quadraticCurveTo(40, -7, 34, -3);
        ctx.quadraticCurveTo(28, -7, 18, -2);
        forma(ctx, "#ffd23f", "#8a6410", 2);
        io(-52 + (t / (svolta - 0.55)) * 74, { passo: (t * 2.2) % 1 }, "felice");
      } else if (!terra) {
        io(22 + vola * 6, { gira: vola * (Math.PI * 1.5), salto: Math.sin(vola * Math.PI) * 58, braccia: [1.7, 1.7] }, "spaventato");
      } else {
        const m = misure(s.io.dna, s.io.fase);
        const q = dopo - 0.15;
        io(24, { gira: -Math.PI / 2 + Math.sin(q * 16) * 0.12 * Math.max(0, 1 - q * 1.4), salto: -(m.H / 2 + m.gambe - m.W) + 1, braccia: [1.2, 1.2] }, q > 1.3 ? s.espressione : "spaventato");
        if (q < 0.8) for (const k of [-1, 1]) sbuffo(ctx, 24 + k * (36 + q * 34), -7, 11 + q * 8, "#e9d9bb", 0.9 - q);
        stelline(ctx, -8, -m.W * 2 * kIo - 14, t);
      }
      break;
    }
    case "litigare": {
      if (!altro) return io(0, { braccia: [1, 1] }, "arrabbiato");
      const zuffa = t > 0.7 && t < Math.max(2, durata - 1.7);
      if (!zuffa) {
        const via = t < 0.7 ? 0 : 1;
        const d = via ? 58 + freno((t - durata + 1.7) / 0.5) * 12 : 62 - t * 26;
        const sbraita = parla(t, !via);
        io(-d, { guarda: [via ? -0.8 : 0.9, 0], braccia: via ? [0.5, 0.5] : [0.4, 1.2 + Math.sin(t * 14) * 0.2], parla: sbraita, inclina: via ? -0.03 : 0.06 }, via ? s.espressione : "arrabbiato", { specchio: !!via });
        pet(altro, d, { guarda: [via ? -0.8 : 0.9, 0], braccia: [0.5, 0.5], parla: via ? 0 : parla(t + 0.4, true), inclina: via ? -0.03 : 0.06 }, "arrabbiato", { specchio: !via });
        if (!via) for (const k of [-1, 1]) stella(ctx, k * 14, -alto(s.io) - 10 + Math.sin(t * 20 + k) * 3, 7, t * 4, "#e4572e", "#7c1d10");
        else for (const x of [-d, d]) sbuffo(ctx, x, -alto(x < 0 ? s.io : altro) - 16 - ((t * 14) % 10), 7, "#f3e6cd", 0.9);
        break;
      }
      const g = Math.sin(t * 22) * 5;
      // Spuntano zampe, orecchie e facce dalla nuvola.
      const pezzi = [[-1, -0.5, s.io], [1, -0.4, altro], [-0.4, -1, altro], [0.5, -0.95, s.io]] as const;
      for (const [i, [px, py, chi]] of pezzi.entries()) if (Math.sin(t * 9 + i * 1.8) > -0.2) {
        ctx.save();
        ctx.translate(px * 50, -44 + py * 34);
        ctx.rotate(Math.atan2(py, px) + Math.PI / 2 + Math.sin(t * 17 + i) * 0.4);
        rett(ctx, -7, -26, 14, 34, 7);
        forma(ctx, chi.dna.colori[0]);
        ctx.restore();
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.283 + t * 1.6, r = 38 + Math.sin(t * 13 + i * 2) * 7;
        cerchio(ctx, Math.cos(a) * r * 1.25 + g, -44 + Math.sin(a) * r * 0.8, 25);
        forma(ctx, "#eadabb", "#a98c62", 2.5);
      }
      cerchio(ctx, g, -44, 50, 38);
      forma(ctx, "#f5e9cf", null);
      ctx.strokeStyle = "#c5a877";
      ctx.lineWidth = 3.5;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc((i - 1.5) * 22 + g, -44 + (i % 2) * 17 - 7, 9, t * 9 + i, t * 9 + i + 4);
        ctx.stroke();
      }
      for (let i = 0; i < 5; i++) {
        const k = (t * 1.5 + i / 5) % 1, a = -0.4 - (i / 4) * 2.4;
        stella(ctx, Math.cos(a) * (50 + k * 48), -44 + Math.sin(a) * (40 + k * 48), 9 * (1 - k * 0.6), t * 5 + i, i % 2 ? "#ffc53d" : "#e4572e", LINEA);
      }
      break;
    }
    case "abbracciare": {
      if (!altro) {
        io(0, { braccia: [1, 1] }, "felice");
        break;
      }
      const v = freno(t / 1.1);
      const mio = misure(s.io.dna, s.io.fase).W * kIo, suo = misure(altro.dna, altro.fase).W * TAGLIA[altro.fase]!;
      const stretto = (mio + suo) * 0.44;
      const d = 74 + (stretto - 74) * v;
      const dondola = v >= 1 ? Math.sin(t * 2.6) * 0.045 : 0;
      ctx.save();
      ctx.rotate(dondola);
      pet(altro, d, { braccia: [0.4, v > 0.6 ? 1.05 : 0.8], passo: v < 0.95 ? (t * 2) % 1 : undefined, inclina: -0.09 * v, palpebre: v > 0.95 ? 1 : 0 }, "felice", { specchio: true });
      io(-d, { braccia: [0.4, v > 0.6 ? 1.05 : 0.8], passo: v < 0.95 ? (t * 2) % 1 : undefined, inclina: 0.09 * v, palpebre: v > 0.95 && s.espressione !== "imbarazzato" ? 1 : 0 }, s.espressione);
      ctx.restore();
      if (v > 0.9) salgono(t - 1, 5, 2, (k, i) => {
        ctx.save();
        ctx.globalAlpha = 1 - k * k;
        cuore(ctx, (i - 2) * 26 + Math.sin(k * 7 + i) * 7, -Math.max(alto(s.io), alto(altro)) * 0.88 - k * 58, 5 + (i % 3) * 2.5);
        ctx.restore();
      });
      break;
    }
    case "regalare": {
      const x = altro ? 56 : 0;
      const passa = freno((t - 0.7) / 0.8);
      if (altro) pet(altro, x, { braccia: passa > 0.5 ? [1, 1] : [0.2, 0.2], salto: dopo > 0 ? salta(dopo, 10) : 0 }, passa > 0.8 ? (male ? "imbarazzato" : "felice") : "neutro", { specchio: true });
      io(-x, { braccia: passa < 1 ? [0.9, 0.9] : [0.3, 0.3], guarda: [0.8, 0] }, s.espressione);
      ctx.save();
      ctx.translate(-22 + passa * 42, -34 * kIo - Math.sin(passa * 3.14) * 24);
      rett(ctx, -14, -13, 28, 25, 3);
      forma(ctx, "#4e9b93");
      ctx.fillStyle = "#ffc53d";
      ctx.fillRect(-3, -12, 6, 23);
      ctx.fillRect(-13, -3, 26, 5);
      for (const k of [-1, 1]) {
        cerchio(ctx, k * 6, -17, 6, 4.4);
        forma(ctx, "#ffc53d", LINEA, 1.6);
      }
      ctx.restore();
      if (passa >= 1 && !male) salgono(t - 1.5, 4, 1.8, (k, i) => {
        ctx.save();
        ctx.globalAlpha = 1 - k;
        cuore(ctx, (i - 1.5) * 24, -96 - k * 46, 7);
        ctx.restore();
      });
      break;
    }
    case "salutare": {
      const onda = 1.35 + Math.sin(t * 11) * 0.3;
      if (altro) pet(altro, 60, { braccia: [0.2, t > 0.9 && !male ? 1.35 + Math.sin(t * 11 + 1) * 0.3 : 0.2], guarda: [0.6, 0] }, t > 0.9 ? eAltro : "neutro", { specchio: true });
      io(altro ? -58 : 0, { braccia: [0.2, onda], guarda: [0.7, 0], salto: salta(t, 4), parla: parla(t, t < 1.4) }, s.espressione);
      if (male && dopo > 0) esclama(ctx, altro ? 60 : 0, -112, freno(dopo * 3), "?");
      break;
    }
    case "parlare": {
      const turno = Math.floor(t / 1.1) % 2 === 0;
      if (altro) pet(altro, 58, { parla: parla(t, !turno), guarda: [0.7, 0], braccia: [0.2, turno ? 0.2 : 0.9] }, dopo > 0 ? eAltro : "neutro", { specchio: true });
      io(altro ? -58 : 0, { parla: parla(t, turno || !altro), guarda: altro ? [0.7, 0] : [Math.sin(t * 2) * 0.8, 0], braccia: [0.2, turno ? 0.95 : 0.2] }, dopo > 0 ? s.espressione : "neutro");
      const x = altro ? (turno ? -40 : 40) : 40, y = -alto(s.io) - 26, k = freno(((t % 1.1) / 1.1) * 4);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(k, k);
      rett(ctx, -24, -17, 48, 27, 12);
      forma(ctx, "#fffcf4");
      poli(ctx, [-5, 9], [6, 9], [x < 0 ? -6 : 8, 18]);
      forma(ctx, "#fffcf4", null);
      for (const i of [-1, 0, 1]) {
        cerchio(ctx, i * 11, -4 + Math.sin(t * 9 + i) * 2, 3);
        forma(ctx, LINEA, null);
      }
      ctx.restore();
      break;
    }
    case "solo": {
      io(0, { guarda: [Math.sin(t * 0.8) * 0.7, 0.8], schiaccia: 0.94, braccia: [0.05, 0.05] }, s.espressione);
      if (s.espressione === "triste" || s.espressione === "imbarazzato" || s.espressione === "spaventato") {
        const y = -alto(s.io) - 40, x = Math.sin(t * 0.9) * 7;
        ctx.strokeStyle = "#5fa9d2";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        for (let i = 0; i < 6; i++) {
          const k = (t * 1.5 + i * 0.37) % 1;
          ctx.globalAlpha = 1 - k;
          ctx.beginPath();
          ctx.moveTo(x - 26 + i * 10, y + 12 + k * 30);
          ctx.lineTo(x - 28 + i * 10, y + 20 + k * 30);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        sbuffo(ctx, x, y, 19, "#8b93ad");
        sbuffo(ctx, x - 2, y - 3, 14, "#a9b0c6");
      }
      // Il cerchio disegnato per terra
      ctx.strokeStyle = "rgba(59, 31, 51, .35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(62, -2, 17, 6, 0, 0, Math.min(6.283, t * 2.2));
      ctx.stroke();
      break;
    }
    case "dormire": {
      io(0, { palpebre: 1, inclina: 0.1 + Math.sin(t * 1.6) * 0.03, schiaccia: 0.95 + Math.sin(t * 1.6) * 0.03 }, "assonnato");
      const m = misure(s.io.dna, s.io.fase);
      ctx.save();
      ctx.scale(kIo, kIo);
      ctx.beginPath();
      ctx.moveTo(-m.W - 14, 1);
      ctx.quadraticCurveTo(-m.W - 6, -m.gambe - m.H * 0.4, 0, -m.gambe - m.H * 0.34);
      ctx.quadraticCurveTo(m.W + 12, -m.gambe - m.H * 0.4, m.W + 18, 1);
      ctx.closePath();
      forma(ctx, "#5b83d6");
      ctx.strokeStyle = "#dbe8ff";
      ctx.lineWidth = 4;
      for (const y of [-7, -19]) {
        ctx.beginPath();
        ctx.moveTo(-m.W - 9, y);
        ctx.quadraticCurveTo(0, y - 5, m.W + 12, y);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = "#3f5fa8";
      salgono(t, 3, 2.7, (k, i) => {
        ctx.globalAlpha = Math.sin(k * 3.14);
        ctx.font = `800 ${16 + k * 17}px 'Grandstander Variable', sans-serif`;
        ctx.fillText("z", 28 + k * 34 + (i % 2) * 5, -alto(s.io) + 4 - k * 52);
        ctx.globalAlpha = 1;
      });
      break;
    }
    case "lavorare": {
      spettatore(-104);
      const n = Math.min(4, 1 + Math.floor(t / 0.55));
      const caduto = male && dopo > 0;
      io(-30, { braccia: dopo > 0 && !male ? [1.6, 1.6] : [0.8, 1.05 + Math.sin(t * 8) * 0.12], guarda: [0.8, -0.2], salto: dopo > 0 && !male ? salta(dopo, 10) : 0 });
      const col = ["#e2a552", "#d9614a", "#4e9b93", "#e8c15a"];
      for (let i = 0; i < n; i++) {
        const q = caduto ? freno((dopo - i * 0.05) / 0.5) : 0;
        ctx.save();
        ctx.translate(48 + (caso(seme, i) - 0.4) * 90 * q, -i * 23 * (1 - q) + (i === n - 1 && dopo < 0 ? -Math.max(0, 0.2 - (t % 0.55)) * 60 : 0));
        ctx.rotate((caso(seme, i + 5) - 0.5) * 2 * q + Math.sin(t * 5) * 0.008 * i);
        rett(ctx, -17, -23, 34, 23, 3);
        forma(ctx, col[i]!);
        ctx.fillStyle = "rgba(255, 252, 240, .85)";
        ctx.fillRect(-8, -16, 16, 9);
        ctx.restore();
      }
      if (dopo > 0 && !male) coriandoli(ctx, dopo, seme);
      break;
    }
    case "ballare": {
      const q = t * 2.9;
      const mossa = (sfasa: number): Posa => ({ inclina: Math.sin(q + sfasa) * 0.17, salto: Math.abs(Math.sin(q + sfasa)) * 11, braccia: [1 + Math.sin(q + sfasa) * 0.7, 1 - Math.sin(q + sfasa) * 0.7] });
      const giu = male && dopo > 0;
      if (altro) pet(altro, 58, giu ? {} : mossa(1.4), giu ? "imbarazzato" : "felice", { specchio: true });
      io(altro ? -58 : 0, giu ? { inclina: 0.05 } : mossa(0), giu ? s.espressione : s.espressione === "orgoglioso" ? "orgoglioso" : "felice");
      if (!giu) salgono(t, 5, 2, (k, i) => {
        ctx.save();
        ctx.globalAlpha = 1 - k;
        nota(ctx, (i - 2) * 34 + Math.sin(k * 8) * 6, -alto(s.io) - 8 - k * 46, 6, ["#e4572e", "#17766f", "#b03a7a"][i % 3]!);
        ctx.restore();
      });
      break;
    }
    case "sorpresa": {
      const arriva = freno(t / 0.7);
      const x = altro ? -30 : -22;
      if (altro) pet(altro, 104, { guarda: [0.7, 0] }, eAltro, { specchio: true });
      io(x, { guarda: [0.9, 0.2], salto: t > 0.7 && t < 1.2 ? Math.sin((t - 0.7) * 6.28) * 22 : dopo > 0 && !male ? salta(dopo, 9) : 0, braccia: t > 0.7 ? [1.4, 1.4] : [0.2, 0.2] }, t < 0.7 ? "neutro" : dopo > 0 ? s.espressione : "spaventato");
      ctx.save();
      ctx.translate(44, -18 - (1 - arriva) * 120 + Math.sin(t * 3) * 3);
      ctx.save();
      ctx.rotate(t * 0.8);
      ctx.fillStyle = "rgba(255, 238, 170, .75)";
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        poli(ctx, [0, 0], [-6, -34], [6, -34]);
        ctx.fill();
      }
      ctx.restore();
      stella(ctx, 0, 0, 16, Math.sin(t * 2) * 0.25);
      ctx.restore();
      esclama(ctx, x, -alto(s.io) - 12, t > 0.7 && t < 2.2 ? freno((t - 0.7) * 5) : 0);
      break;
    }
    case "esultare": {
      if (altro) pet(altro, 60, { braccia: [1.5, 1.5], salto: salta(t + 0.25, 15) }, eAltro, { specchio: true });
      io(altro ? -56 : 0, { braccia: [1.55 + Math.sin(t * 13) * 0.15, 1.55 - Math.sin(t * 13) * 0.15], salto: salta(t, 24), schiaccia: Math.sin(t * 6.5) < -0.7 ? 0.93 : 1 }, s.espressione);
      coriandoli(ctx, t % 2.7, seme + Math.floor(t / 2.7));
      break;
    }
  }
}
