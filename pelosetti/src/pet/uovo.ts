import { rng, tra } from "../sim/rng";
import type { Uovo } from "../sim/partita";
import { tono } from "./dna";
import type { Ctx } from "./disegno";

/** Contorno dell'uovo, base in (0,0), alto circa 100. */
function sagoma(ctx: Ctx) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-46, 0, -46, -52, -24, -84);
  ctx.bezierCurveTo(-13, -101, 13, -101, 24, -84);
  ctx.bezierCurveTo(46, -52, 46, 0, 0, 0);
  ctx.closePath();
}

const CREPE: [number, number][][] = [
  [[-4, -96], [3, -84], [-7, -74], [2, -64]],
  [[-37, -48], [-24, -54], [-15, -43], [-3, -53], [2, -64]],
  [[2, -64], [13, -52], [21, -60], [30, -46], [39, -50]],
];

export function disegnaUovo(ctx: Ctx, u: Uovo, t: number, crepe = 0, metà?: "sopra" | "sotto"): void {
  const { dna } = u;
  const [a, b, c] = dna.colori;
  const r = rng("guscio", dna.seme);
  ctx.save();
  if (!metà) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 38, 7, 0, 0, 7);
    ctx.fillStyle = "rgba(45, 22, 52, 0.22)";
    ctx.fill();
    const f = u.movimento;
    if (f === "dondola") ctx.rotate(Math.sin(t * 2.2) * 0.1);
    else if (f === "saltella") {
      const s = Math.max(0, Math.sin(t * 4.2));
      ctx.translate(0, -s * 9);
      ctx.scale(1 + (s < 0.1 ? 0.03 : 0), 1 - (s < 0.1 ? 0.04 : 0));
    } else ctx.translate(Math.sin(t * 34) * (Math.sin(t * 1.9) > 0.2 ? 1.4 : 0), 0);
  } else {
    // Metà guscio, tagliato a zig-zag.
    ctx.beginPath();
    const y = metà === "sopra" ? -130 : 20;
    ctx.moveTo(-60, y);
    ctx.lineTo(-60, -50);
    for (let x = -48, i = 0; x <= 60; x += 12, i++) ctx.lineTo(x, i % 2 ? -46 : -60);
    ctx.lineTo(60, y);
    ctx.clip();
  }
  sagoma(ctx);
  ctx.fillStyle = b;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = a;
  switch (dna.motivo) {
    case "macchie":
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.ellipse(tra(r, -38, 38), tra(r, -92, -4), tra(r, 6, 11), tra(r, 5, 10), r() * 3, 0, 7);
        ctx.fill();
      }
      break;
    case "strisce":
      for (const y of [-78, -54, -30, -8]) {
        ctx.beginPath();
        ctx.moveTo(-50, y);
        ctx.quadraticCurveTo(0, y + 13, 50, y);
        ctx.lineTo(50, y + 9);
        ctx.quadraticCurveTo(0, y + 22, -50, y + 9);
        ctx.fill();
      }
      break;
    case "maschera":
      for (const [x, y, k] of [[0, -58, 17], [-26, -22, 10], [27, -24, 10], [0, -6, 8]] as const) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const q = i % 2 ? k * 0.52 : k, w = (i / 10) * Math.PI * 2 - Math.PI / 2;
          ctx.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q);
        }
        ctx.fill();
      }
      break;
    case "duetoni":
      ctx.beginPath();
      ctx.moveTo(-60, -42);
      for (let x = -48, i = 0; x <= 60; x += 12, i++) ctx.lineTo(x, i % 2 ? -36 : -52);
      ctx.lineTo(60, 10);
      ctx.lineTo(-60, 10);
      ctx.fill();
      break;
    default:
      ctx.fillStyle = a;
      ctx.fillRect(-60, -120, 120, 140);
      ctx.fillStyle = b;
      ctx.beginPath();
      ctx.moveTo(0, -36);
      ctx.bezierCurveTo(-20, -52, -12, -68, 0, -58);
      ctx.bezierCurveTo(12, -68, 20, -52, 0, -36);
      ctx.fill();
  }
  ctx.fillStyle = c;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(tra(r, -36, 36), tra(r, -90, -6), tra(r, 1.4, 2.8), 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(66, 22, 60, 0.13)";
  ctx.beginPath();
  ctx.rect(-60, -120, 120, 140);
  ctx.ellipse(-7, -56, 38, 52, 0, 0, Math.PI * 2, true);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
  ctx.beginPath();
  ctx.ellipse(-14, -74, 6, 12, 0.5, 0, 7);
  ctx.fill();
  ctx.restore();
  sagoma(ctx);
  ctx.strokeStyle = tono(a, -0.5);
  ctx.lineWidth = 2.4;
  ctx.stroke();
  if (!metà) {
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#3b1d2e";
    for (const linea of CREPE.slice(0, crepe)) {
      ctx.beginPath();
      linea.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  }
  ctx.restore();
}
