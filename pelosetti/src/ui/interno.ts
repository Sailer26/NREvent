/** L'interno di una casa abitata: chi c'è cammina davvero, aggirando i mobili che fanno da barriera. */
import { daIso, iso } from "../city/mappa";
import { disegnaArredi, disegnaStanza, MURO, type Ospite } from "../city/stanza";
import { CASE } from "../data/negozio";
import { disegnaPelosetto, type Ctx } from "../pet/disegno";
import type { DNA } from "../pet/dna";
import { cellaLibera, stradaInCasa, type Cella } from "../sim/case";
import type { Arredo, Espressione } from "../sim/tipi";
import { riduciMoto } from "./dom";
import { anima, tela } from "./tele";

export interface Abitante {
  id: string;
  dna: DNA;
  fase: number;
  espressione: Espressione;
  indossa?: readonly string[];
}
interface Passo {
  via: Cella[];
  /** Casella da cui è partito e secondo di partenza. */
  da: Cella;
  t0: number;
  riposo: number;
}
const VELOCE = 2.6;
/** Dove stava ognuno: resta tra un ridisegno e l'altro, finché la casa è la stessa. */
const posizioni = new Map<string, Cella>();
let casaDi = "";

export interface Interno {
  el: HTMLCanvasElement;
  /** Manda il protagonista in una casella. Falso se è bloccata. */
  vai: (c: Cella) => boolean;
  /** Manda chiunque in una casella, da dove si trova. */
  muovi: (id: string, c: Cella) => void;
}

export function interno(o: {
  chiave: string; livello: number; arredi: Arredo[]; abitanti: Abitante[]; largo: number;
  sopra?: (c: Ctx, L: number) => void; dopo?: (c: Ctx, a: Arredo) => void;
  /** Coordinate in pixel della stanza e casella toccata. Vero se il tocco è già stato usato. */
  /** Stanza condivisa: nessuno gira da solo, le mosse le decide il server. */
  vivo?: { posti: Record<string, Cella>; cammina: (c: Cella) => void; fumetto: (id: string) => string | null };
  tocca?: (px: number, py: number, cella: Cella) => boolean; bloccato?: () => void; etichetta: string;
}): Interno {
  const L = CASE[o.livello]!.lato, w = o.largo;
  const k = w / (L * 64 + 26), a = Math.round((L * 32 + MURO + 26) * k), ox = w / 2 / k, oy = MURO + 8;
  if (casaDi !== o.chiave) {
    posizioni.clear();
    casaDi = o.chiave;
  }
  const libera = (c: Cella) => cellaLibera(o.livello, o.arredi, ...c);
  const caselle: Cella[] = [];
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (libera([x, y])) caselle.push([x, y]);
  // Ognuno ha la sua casella: chi non ci sta più si sposta in quella libera più centrale.
  const prese = new Set<string>();
  const passi = new Map<string, Passo>();
  const presenti: Abitante[] = [];
  for (const p of o.abitanti) {
    let c = o.vivo?.posti[p.id] ?? posizioni.get(p.id);
    if (!c || !libera(c) || prese.has(String(c)))
      c = caselle.filter((x) => !prese.has(String(x))).sort((q, r) => Math.hypot(q[0] - L / 2, q[1] - L / 2) - Math.hypot(r[0] - L / 2, r[1] - L / 2))[0];
    if (!c) continue;
    prese.add(String(c));
    posizioni.set(p.id, c);
    passi.set(p.id, { via: [], da: c, t0: 0, riposo: 1 + presenti.length * 1.3 });
    presenti.push(p);
  }
  const fondo = tela(w, a);
  fondo.ctx.scale(k, k);
  fondo.ctx.translate(ox, oy);
  disegnaStanza(fondo.ctx, o.livello);
  let adesso = 0;
  const dove = (p: Passo, t: number) => {
    const q = Math.max(0, (t - p.t0) * VELOCE), i = Math.min(p.via.length, Math.floor(q)), f = q - i;
    const da = i ? p.via[i - 1]! : p.da, a2 = p.via[i];
    return { cella: a2 && f > 0.5 ? a2 : da, x: da[0] + (a2 ? (a2[0] - da[0]) * f : 0), y: da[1] + (a2 ? (a2[1] - da[1]) * f : 0), dx: a2 ? a2[0] - da[0] : 0, dy: a2 ? a2[1] - da[1] : 0, mosso: !!a2, q };
  };
  const muovi = (id: string, a2: Cella, pausa: number): boolean => {
    const p = passi.get(id);
    if (!p) return false;
    const da = dove(p, adesso).cella, via = stradaInCasa(o.livello, o.arredi, da, a2);
    if (!via) return false;
    passi.set(id, { via, da, t0: adesso, riposo: adesso + via.length / VELOCE + pausa });
    posizioni.set(id, a2);
    return true;
  };
  const el = anima(w, a, (c, t) => {
    adesso = t;
    c.drawImage(fondo.el, 0, 0, w, a);
    c.scale(k, k);
    c.translate(ox, oy);
    o.sopra?.(c, L);
    const chi: Ospite[] = presenti.map((p) => {
      let s = passi.get(p.id)!;
      if (!o.vivo && t > s.riposo && !riduciMoto()) {
        const qui = posizioni.get(p.id)!, occupate = new Set([...posizioni].filter(([id]) => id !== p.id).map(([, x]) => String(x)));
        const v = caselle.filter((x) => Math.abs(x[0] - qui[0]) + Math.abs(x[1] - qui[1]) === 1 && !occupate.has(String(x)));
        if (v.length) muovi(p.id, v[Math.floor(Math.random() * v.length)]!, 2 + Math.random() * 3);
        else s.riposo = t + 3;
        s = passi.get(p.id)!;
      }
      const d = dove(s, t);
      return { x: d.x + 0.5, y: d.y + 0.5, disegna: (g: Ctx) => {
        g.scale(0.5, 0.5);
        disegnaPelosetto(g, p.dna, { fase: p.fase, espressione: p.espressione, indossa: p.indossa, ombra: true, specchio: d.dx - d.dy < 0, spalle: d.mosso && d.dx + d.dy < 0, posa: { t: t + p.id.length, passo: d.mosso ? d.q * 0.9 : undefined, palpebre: (t + p.id.charCodeAt(p.id.length - 1)) % 3.9 > 3.7 ? 1 : 0 } });
      } };
    });
    disegnaArredi(c, o.arredi, t, chi, (r) => o.dopo?.(c, r));
    if (o.vivo) for (const p of presenti) {
      const testo = o.vivo.fumetto(p.id);
      if (!testo) continue;
      const d = dove(passi.get(p.id)!, t), [bx, by] = iso(d.x + 0.5, d.y + 0.5), corpo = 15 / k;
      c.font = `700 ${corpo}px "Nunito Variable", sans-serif`;
      const mezzo = c.measureText(testo).width / 2 + 9 / k, alto = 26 / k, cy = by - 78;
      const cx = Math.max(-ox + mezzo + 3, Math.min(w / k - ox - mezzo - 3, bx));
      c.fillStyle = "#3b1f33";
      c.beginPath();
      c.roundRect(cx - mezzo, cy - alto, mezzo * 2, alto, 10 / k);
      c.fill();
      c.fillStyle = "#fff7e8";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(testo, cx, cy - alto / 2);
    }
  }, "stanza", true);
  const vai = (c: Cella) => {
    // Se la casella è di qualcuno ci si ferma accanto.
    const presa = [...posizioni].some(([id, x]) => id !== "io" && x[0] === c[0] && x[1] === c[1]);
    const meta = presa ? caselle.find((x) => Math.abs(x[0] - c[0]) + Math.abs(x[1] - c[1]) === 1 && ![...posizioni].some(([id, y]) => id !== "io" && String(y) === String(x))) : c;
    if (!meta || !muovi("io", meta, 9)) return false;
    o.vivo?.cammina(meta);
    return true;
  };
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", o.etichetta);
  el.dataset.id = "stanza";
  el.tabIndex = 0;
  el.addEventListener("click", (e) => {
    const r = el.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * w / k - ox, py = ((e.clientY - r.top) / r.height) * a / k - oy;
    const cella = daIso(px, py).map(Math.floor) as Cella;
    if (o.tocca?.(px, py, cella)) return;
    if (cella[0] < 0 || cella[1] < 0 || cella[0] >= L || cella[1] >= L) return;
    if (!vai(cella)) o.bloccato?.();
  });
  el.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], qui = posizioni.get("io");
    if (!d || !qui) return;
    e.preventDefault();
    vai([qui[0] + d[0]!, qui[1] + d[1]!]);
  });
  return { el, vai, muovi: (id, c) => {
    const p = posizioni.get(id);
    if (!p || (p[0] === c[0] && p[1] === c[1])) return;
    // Se i mobili chiudono la strada, ma il server dice che è lì, ci va senza camminare.
    if (muovi(id, c, 9)) return;
    posizioni.set(id, c);
    passi.set(id, { via: [], da: c, t0: adesso, riposo: Infinity });
  } };
}
export const contorno = (c: Ctx, x: number, y: number, w: number, d: number) => {
  c.beginPath();
  [[0, 0], [w, 0], [w, d], [0, d]].forEach(([u, v], i) => c[i ? "lineTo" : "moveTo"](...iso(x + u!, y + v!)));
  c.closePath();
};
