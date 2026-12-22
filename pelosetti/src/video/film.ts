/** Disegna il minivideo: ogni fotogramma dipende solo dal copione e dal tempo. */
import { disegnaEdificio, ingombro } from "../city/edifici";
import { granelli } from "../city/cielo";
import { esa, MARE, ORE, sfuma } from "../city/luce";
import { CASETTE, EDIFICI, iso, isolatoDi } from "../city/mappa";
import { disegnaPorta, disegnaTerreno } from "../city/terreno";
import { GIORNI_SPECIALI, type Cielo } from "../data/speciali";
import { T } from "../data/interfaccia";
import { disegnaAzione, type AttoreInScena } from "../pet/azioni";
import { disegnaPelosetto, misure, TAGLIA, type Ctx } from "../pet/disegno";
import { hash } from "../sim/rng";
import { riempi } from "../sim/testo";
import type { Evento, LuogoId, Ricordo } from "../sim/tipi";
import { ALTO, LARGO, regia, type Copione } from "./regia";

const INCHIOSTRO = "#3b1f33";
const TITOLI = '"Grandstander Variable", "Trebuchet MS", sans-serif';
/** Dove poggiano i piedi e dove finiscono le scritte: sotto, i social mettono i loro pulsanti. */
const TERRA = 1290;
const SCRITTE = 1545;
/** Margine del fondale, per potersi avvicinare senza bordi. */
const M = 0.08;

const freno = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const rimbalzo = (x: number) => {
  const k = Math.min(1, Math.max(0, x)) - 1;
  return 1 + 2.4 * k ** 3 + 1.4 * k ** 2;
};
/** Ogni tappa ha la sua ora del giorno. */
const LUCE = [0.1, 0.35, 0.68, 0.84];

/** Ogni giorno ha i suoi colori: fondo, raggi, collina. */
const TINTE = [["#ffc53d", "#ffd56b", "#e9782f"], ["#5bb8a6", "#74c8b7", "#17766b"], ["#f28ab2", "#f7a5c4", "#b0416f"], ["#6fa8e0", "#8abaea", "#34568f"], ["#f08a4b", "#f7a068", "#8a3a4c"]] as const;

export class Film {
  private readonly speciale?: { nome: string; cielo: Cielo };
  readonly copione: Copione;
  private fondali = new Map<string, HTMLCanvasElement>();
  constructor(readonly r: Ricordo) {
    this.copione = regia(r);
    this.speciale = GIORNI_SPECIALI.find((x) => x.id === r.speciale);
  }
  get durata() {
    return this.copione.durata;
  }

  /** Disegna il secondo t su una tela larga w e alta w·16/9. */
  disegna(c: Ctx, t: number, w: number): void {
    const q = this.copione.quadri;
    let i = q.findIndex((x) => t < x.t1);
    if (i < 0) i = q.length - 1;
    c.save();
    c.scale(w / LARGO, w / LARGO);
    const k = (t - q[i]!.t0) / 0.36;
    if (i > 0 && k < 1) {
      // Il quadro nuovo si apre a cerchio su quello vecchio.
      this.quadro(c, i - 1, q[i]!.t0 - 0.001);
      c.save();
      c.beginPath();
      c.arc(LARGO / 2, 1000, 30 + freno(k) * 1250, 0, 7);
      c.lineWidth = 44;
      c.strokeStyle = "#fff4dc";
      c.stroke();
      c.clip();
      this.quadro(c, i, t);
      c.restore();
    } else this.quadro(c, i, t);
    c.restore();
  }

  private quadro(c: Ctx, i: number, t: number) {
    const q = this.copione.quadri[i]!;
    c.save();
    if (q.tipo === "apertura") this.apertura(c, t - q.t0);
    else if (q.tipo === "scena") this.scena(c, q.evento, t - q.t0, q.t1 - q.t0, q.zitto, i);
    else this.finale(c, q.evento, t - q.t0);
    c.restore();
  }

  private get io(): AttoreInScena {
    return { dna: this.r.attori[0]!.dna, fase: this.r.fase, indossa: this.r.indossa };
  }
  /** Scala perché il protagonista sia alto tot pixel, cucciolo o adulto. */
  private scala(alto: number) {
    const m = misure(this.r.attori[0]!.dna, this.r.fase);
    return alto / ((m.H + m.gambe) * TAGLIA[this.r.fase]!);
  }
  private altri(e: Evento): AttoreInScena[] {
    return e.altri.map((id) => this.r.attori.find((a) => a.id === id)).filter((a) => !!a).map((a) => ({ dna: a.dna, fase: 1 + (a.dna.seme % 2) }));
  }

  private raggi(c: Ctx, fondo: string, raggio: string, cy: number, gira: number) {
    c.fillStyle = fondo;
    c.fillRect(0, 0, LARGO, ALTO);
    c.fillStyle = raggio;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + gira;
      c.beginPath();
      c.moveTo(LARGO / 2, cy);
      c.lineTo(LARGO / 2 + Math.cos(a) * 1900, cy + Math.sin(a) * 1900);
      c.lineTo(LARGO / 2 + Math.cos(a + 0.26) * 1900, cy + Math.sin(a + 0.26) * 1900);
      c.fill();
    }
  }

  private apertura(c: Ctx, t: number) {
    const tinte = TINTE[this.r.giorno % TINTE.length]!;
    this.raggi(c, tinte[0], tinte[1], 1060, t * 0.25);
    c.beginPath();
    c.ellipse(LARGO / 2, 1960, 1000, 640, 0, 0, 7);
    c.fillStyle = tinte[2];
    c.fill();
    const s = rimbalzo(t / 0.45), io = this.io;
    c.save();
    c.translate(LARGO / 2, 1460);
    const k = this.scala(560);
    c.scale(k, k);
    const su = Math.abs(Math.sin(t * 7)) * 12 * (1 - Math.min(1, t));
    disegnaPelosetto(c, io.dna, { ...io, espressione: "felice", ombra: true, posa: { t, salto: su, schiaccia: su < 2 ? 0.95 : 1, braccia: [1.6, 1.6] } });
    c.restore();
    // Il nome si legge già dal primo fotogramma.
    c.save();
    c.translate(LARGO / 2, 500);
    c.scale(0.82 + 0.18 * s, 0.82 + 0.18 * s);
    c.rotate(-0.03);
    this.titolo(c, this.r.attori[0]!.nome, 0, 0, 178, 860);
    c.restore();
    c.save();
    c.translate(LARGO / 2, 680);
    c.scale(0.9 + 0.1 * s, 0.9 + 0.1 * s);
    c.rotate(0.02);
    // Il cartellino dice cosa aspettarsi: la puntata, il giorno speciale o il giorno e basta.
    const testo = this.r.puntata ?? this.speciale?.nome ?? riempi(T.giorno, { n: this.r.giorno });
    c.font = `800 84px ${TITOLI}`;
    const lungo = c.measureText(testo).width;
    if (lungo > 800) c.font = `800 ${(84 * 800) / lungo}px ${TITOLI}`;
    const w = c.measureText(testo).width + 90;
    c.beginPath();
    c.roundRect(-w / 2, -62, w, 124, 40);
    c.fillStyle = INCHIOSTRO;
    c.fill();
    c.fillStyle = "#ffd76a";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(testo, 0, 6);
    c.restore();
    this.cielo(c, t);
  }

  private titolo(c: Ctx, testo: string, x: number, y: number, corpo: number, max: number) {
    c.font = `850 ${corpo}px ${TITOLI}`;
    const l = c.measureText(testo).width;
    if (l > max) c.font = `850 ${(corpo * max) / l}px ${TITOLI}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.strokeStyle = INCHIOSTRO;
    c.lineWidth = corpo * 0.2;
    c.strokeText(testo, x, y + corpo * 0.05);
    c.strokeText(testo, x, y);
    c.fillStyle = "#fffaf0";
    c.fillText(testo, x, y);
  }

  private scena(c: Ctx, e: Evento, t: number, durata: number, zitto: boolean, i: number) {
    const f = this.fondale(e.luogo, e.visita?.casetta, this.speciale?.cielo === "buio" ? 0.93 : LUCE[Math.min(3, e.slot)]!);
    // La macchina da presa si avvicina o scivola di lato, piano.
    const p = t / durata, lato = i % 2 ? 1 : -1;
    const z = 1 + (i % 2 ? 0.07 * p : 0.07 * (1 - p));
    c.save();
    c.translate(LARGO / 2 + lato * (p - 0.5) * 36, TERRA);
    c.scale(z, z);
    c.translate(-LARGO / 2, -TERRA);
    c.drawImage(f, -LARGO * M, -ALTO * M, LARGO * (1 + 2 * M), ALTO * (1 + 2 * M));
    c.translate(LARGO / 2, TERRA);
    const k = [4.5, 4.1, 3.75, 3.55][this.r.fase]!;
    c.scale(k, k);
    disegnaAzione(c, { azione: e.azione, tipo: e.tipo, espressione: e.espressione, io: this.io, altri: this.altri(e), t, durata, seme: hash(e.id, this.r.seme) });
    c.restore();
    this.cielo(c, t + i * 5);
    if (!zitto && t > 1.5) this.fumetto(c, e.dice, LARGO / 2 - 40, 780, 60, 700, rimbalzo((t - 1.5) / 0.3), 870, e.altri.length ? -90 : -40);
    this.didascalia(c, e.testo, freno((t - 0.25) / 0.3));
  }

  private cielo(c: Ctx, t: number) {
    for (const g of granelli(this.speciale?.cielo, t, LARGO, ALTO, 3)) {
      c.save();
      c.globalAlpha = g.alfa;
      c.translate(g.x, g.y);
      c.fillStyle = c.strokeStyle = g.colore;
      c.lineCap = "round";
      c.beginPath();
      if (g.forma === "cerchio") {
        c.arc(0, 0, g.r, 0, 7);
        c.fill();
      } else if (g.forma === "carta") {
        c.rotate(g.a);
        c.fillRect(-g.r, -g.r * 0.6, g.r * 2, g.r * 1.2);
      } else {
        const scia = g.forma === "scia";
        c.lineWidth = scia ? 8 : 4;
        c.moveTo(0, 0);
        c.lineTo(-(scia ? Math.cos(g.a) : -Math.sin(g.a)) * g.r, -(scia ? Math.sin(g.a) : Math.cos(g.a)) * g.r);
        c.stroke();
      }
      c.restore();
    }
  }

  private didascalia(c: Ctx, testo: string, k: number) {
    if (k <= 0) return;
    c.font = `750 54px ${TITOLI}`;
    const righe = aCapo(c, testo, 740);
    const a = righe.length * 66 + 44, w = Math.max(...righe.map((r) => c.measureText(r).width)) + 88;
    c.save();
    c.globalAlpha = k;
    // Spostata a sinistra: a destra i social mettono la colonna dei pulsanti.
    c.translate(LARGO / 2 - 40, SCRITTE - a + (1 - k) * 40);
    c.beginPath();
    c.roundRect(-w / 2, 0, w, a, 34);
    c.fillStyle = INCHIOSTRO;
    c.fill();
    c.fillStyle = "#fffaf0";
    c.textAlign = "center";
    c.textBaseline = "middle";
    righe.forEach((r, i) => c.fillText(r, 0, 58 + i * 66));
    c.restore();
  }

  /** Fumetto con la punta in basso, appoggiato a y. */
  private fumetto(c: Ctx, testo: string, x: number, y: number, corpo: number, max: number, s: number, punta: number, px = 0) {
    c.font = `800 ${corpo}px ${TITOLI}`;
    const righe = aCapo(c, testo, max), alt = corpo * 1.2;
    const a = righe.length * alt + corpo * 1.1, w = Math.max(...righe.map((r) => c.measureText(r).width)) + corpo * 1.7;
    c.save();
    c.translate(x, punta);
    c.scale(s, s);
    c.translate(0, y - punta);
    c.beginPath();
    c.roundRect(-w / 2, -a, w, a, corpo * 0.8);
    c.moveTo(px - corpo * 0.6, -4);
    c.lineTo(px - corpo * 0.1, punta - y);
    c.lineTo(px + corpo * 0.7, -4);
    c.closePath();
    c.strokeStyle = INCHIOSTRO;
    c.lineWidth = 16;
    c.lineJoin = "round";
    c.stroke();
    c.fillStyle = "#fffcf4";
    c.fill();
    c.fillStyle = INCHIOSTRO;
    c.textAlign = "center";
    c.textBaseline = "middle";
    righe.forEach((r, i) => c.fillText(r, 0, -a + corpo * 0.55 + alt * (i + 0.55)));
    c.restore();
  }

  private finale(c: Ctx, e: Evento, t: number) {
    const triste = ["triste", "spaventato", "assonnato"].includes(e.espressione);
    const tinte = TINTE[(this.r.giorno + 2) % TINTE.length]!;
    this.raggi(c, triste ? "#3f7f9a" : tinte[0], triste ? "#4a8ca8" : tinte[1], 1150, t * 0.12);
    c.beginPath();
    c.ellipse(LARGO / 2, 2010, 1050, 640, 0, 0, 7);
    c.fillStyle = triste ? "#8cc3a8" : tinte[2];
    c.fill();
    const io = this.io, altro = this.altri(e)[0];
    if (altro) {
      // Chi c'era si affaccia da dietro.
      c.save();
      c.translate(850 + (1 - freno((t - 0.7) / 0.4)) * 420, 1370);
      c.scale(-4.6, 4.6);
      disegnaPelosetto(c, altro.dna, { ...altro, espressione: e.tipo === "litigio" ? "arrabbiato" : e.tipo === "disastro" ? "imbarazzato" : "felice", ombra: true, posa: { t: t + 1 } });
      c.restore();
    }
    c.save();
    c.translate(altro ? 400 : LARGO / 2, 1470);
    const k = this.scala(altro ? 500 : 600);
    const parla = t > 0.3 && t < 1.8 ? Math.abs(Math.sin(t * 13)) : 0;
    c.scale(k, k);
    disegnaPelosetto(c, io.dna, { ...io, espressione: e.espressione, ombra: true, posa: { t, schiaccia: 1 - parla * 0.035, parla, palpebre: t % 1.9 > 1.75 ? 1 : 0 } });
    c.restore();
    this.fumetto(c, e.dice, LARGO / 2, 670, 92, 760, rimbalzo((t - 0.15) / 0.35), 790, altro ? -90 : 0);
    c.save();
    c.globalAlpha = freno((t - 1) / 0.5);
    this.titolo(c, T.video.grazie, LARGO / 2, 150, 70, 500);
    c.restore();
  }

  /** La città vera, da vicino: terreno ed edifici attorno al posto. */
  private fondale(luogo: LuogoId, casetta: number | undefined, luce: number): HTMLCanvasElement {
    const k = `${luogo}${casetta ?? ""}|${luce}`;
    let cv = this.fondali.get(k);
    if (cv) return cv;
    cv = document.createElement("canvas");
    const W = LARGO * (1 + 2 * M), H = ALTO * (1 + 2 * M);
    cv.width = Math.round(W);
    cv.height = Math.round(H);
    const c = cv.getContext("2d")!;
    const e0 = casetta === undefined ? EDIFICI.find((e) => e.luogo === luogo) : CASETTE[casetta];
    const b = isolatoDi(luogo);
    const campo = luogo === "campo", orto = luogo === "orto", piazza = luogo === "piazza";
    const fx = campo || orto ? b.x + 2.5 : e0!.x + e0!.lato / 2, fy = campo || orto ? b.y + 2.5 : e0!.y + e0!.lato / 2;
    const Z = luogo === "casa" ? (casetta === undefined ? 5 : 6.4) : piazza ? 4.4 : campo ? 4.2 : 4.5;
    const [ox, oy] = iso(fx, fy), cy = campo ? 1080 : orto ? 960 : piazza ? 850 : 900;
    c.fillStyle = esa(sfuma(MARE, 0.4));
    c.fillRect(0, 0, W, H);
    c.translate(LARGO * M + LARGO / 2, ALTO * M + cy);
    c.scale(Z, Z);
    c.translate(-ox, -oy);
    disegnaTerreno(c);
    const vicini = EDIFICI.filter((e) => {
      const q = ingombro(e), [x, y] = iso(e.x, e.y);
      const sx = (x - ox) * Z + LARGO / 2, base = (y + e.lato * 32 - oy) * Z + cy;
      // Davanti ai protagonisti non deve esserci niente.
      return (e === e0 || base < 1120) && base > -200 && sx + (q.x + q.w) * Z > -120 && sx + q.x * Z < LARGO + 120 && !(e !== e0 && base > 700 && Math.abs(sx - LARGO / 2) < 330 && e.tipo === "albero");
    }).sort((x, y) => x.x + x.y + x.lato - y.x - y.y - y.lato);
    for (const e of vicini) disegnaEdificio(c, e, "base", this.r.casa);
    if (campo) disegnaPorta(c, b.x + 0.3, b.y + 1.9, b.y + 3.1);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "multiply";
    c.fillStyle = esa(sfuma(ORE, luce));
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = "source-over";
    if (this.speciale?.cielo === "neve") {
      // Il bianco schiarisce tutto, ma lascia leggere le forme.
      c.fillStyle = "rgba(240,248,255,.5)";
      c.fillRect(0, 0, W, H);
    }
    if (luce > 0.76 && this.speciale?.cielo !== "buio") {
      c.translate(LARGO * M + LARGO / 2, ALTO * M + cy);
      c.scale(Z, Z);
      c.translate(-ox, -oy);
      for (const e of vicini) disegnaEdificio(c, e, "luci", this.r.casa);
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
    // Stacca chi recita dallo sfondo.
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgba(255,244,220,.28)");
    g.addColorStop(0.4, "rgba(255,244,220,.1)");
    g.addColorStop(0.68, "rgba(255,244,220,0)");
    g.addColorStop(1, "rgba(59,31,51,.45)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    this.fondali.set(k, cv);
    return cv;
  }

  libera() {
    this.fondali.clear();
  }
}

function aCapo(c: Ctx, testo: string, max: number): string[] {
  const out: string[] = [];
  let riga = "";
  for (const p of testo.split(" ")) {
    const n = riga ? `${riga} ${p}` : p;
    if (riga && c.measureText(n).width > max) {
      out.push(riga);
      riga = p;
    } else riga = n;
  }
  return riga ? [...out, riga] : out;
}
