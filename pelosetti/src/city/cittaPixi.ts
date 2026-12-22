/** La città in PixiJS: texture disegnate una volta, ordinate per profondità, con luce che cambia. */
import { Application, Container, Graphics, Sprite, Texture } from "pixi.js";
import { NOME_LUOGO } from "../data/testi";
import { disegnaAzione } from "../pet/azioni";
import { disegnaPelosetto, TAGLIA, type Ctx } from "../pet/disegno";
import { hexRgb } from "../pet/dna";
import { faseCrescita } from "../sim/giornata";
import { hash } from "../sim/rng";
import type { Espressione, LuogoId, Pelosetto, Stato } from "../sim/tipi";
import { riduciMoto } from "../ui/dom";
import { disegnaEdificio, ingombro } from "./edifici";
import { daIso, EDIFICI, iso, isolatoDi, ISOLATI_MAPPA, LATO, TX, TY, type Edificio } from "./mappa";
import type { Orario } from "./orario";
import { BORDO, disegnaPorta, disegnaTerreno, RIQUADRO } from "./terreno";
import type { Vista } from "./vista";

/** Quanto è grande un pelosetto in città: un'unità del disegno in pixel a zoom 1. */
const SCALA = 0.46;
const RES = 2;
const Z_MIN = 0.32;
const Z_MAX = 2.4;

const tela = (w: number, h: number, res: number, f: (c: Ctx) => void): Texture => {
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(w * res);
  cv.height = Math.ceil(h * res);
  const c = cv.getContext("2d")!;
  c.scale(res, res);
  f(c);
  const t = Texture.from(cv);
  t.source.scaleMode = "linear";
  return t;
};

const ORE: [number, string][] = [[0, "#ffe9cf"], [0.18, "#ffffff"], [0.52, "#ffffff"], [0.7, "#ffd9a8"], [0.82, "#e79f9c"], [0.92, "#8f88bd"], [1, "#6d70ad"]];
const MARE: [number, string][] = [[0, "#8fd0cf"], [0.18, "#6cc3c9"], [0.6, "#6cc3c9"], [0.78, "#e59a80"], [0.9, "#5b5a91"], [1, "#2f3566"]];
function sfuma(tab: [number, string][], v: number): number {
  let i = 1;
  while (i < tab.length - 1 && v > tab[i]![0]) i++;
  const [a, x] = tab[i - 1]!, [b, y] = tab[i]!;
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  const p = hexRgb(x), q = hexRgb(y);
  return (Math.round(p[0] + (q[0] - p[0]) * k) << 16) | (Math.round(p[1] + (q[1] - p[1]) * k) << 8) | Math.round(p[2] + (q[2] - p[2]) * k);
}

const L_PET = 190, A_PET = 200;

/** Un pelosetto in città: fotogrammi preparati quando servono e riusati. */
class Fantoccio {
  readonly s = new Sprite();
  private foto = new Map<string, Texture>();
  chiave = "";
  constructor(readonly id: string, readonly p: Pelosetto, readonly fase: number, readonly indossa: readonly string[]) {
    this.s.anchor.set(0.5, (A_PET - 16) / A_PET);
    this.s.scale.set(SCALA);
  }
  mostra(e: Espressione, passo: number | null, specchio: boolean, spalle: boolean, chiusi: boolean) {
    const n = passo === null ? -1 : Math.floor((((passo * 0.62) % 1) + 1) % 1 * 8);
    const k = `${e}${n}${spalle ? "s" : ""}${chiusi ? "c" : ""}`;
    if (k !== this.chiave) {
      let t = this.foto.get(k);
      if (!t) {
        // La definizione segue la densità dello schermo senza riempire la memoria.
        const res = Math.min(2, Math.max(1, SCALA * devicePixelRatio * 1.7)) * (this.id === "io" ? 1.25 : 1);
        t = tela(L_PET, A_PET, res, (c) => {
          c.translate(L_PET / 2, A_PET - 16);
          disegnaPelosetto(c, this.p.dna, { fase: this.fase, espressione: e, indossa: this.indossa, spalle, ombra: true, posa: { t: n < 0 ? 0 : n / 3, passo: n < 0 ? undefined : n / 8, palpebre: chiusi ? 1 : 0 } });
        });
        t.source.resolution = res;
        this.foto.set(k, t);
        if (this.foto.size > 26) {
          const vecchia = this.foto.keys().next().value!;
          this.foto.get(vecchia)!.destroy(true);
          this.foto.delete(vecchia);
        }
      }
      this.s.texture = t;
      this.chiave = k;
    }
    this.s.scale.x = specchio ? -SCALA : SCALA;
  }
  distruggi() {
    this.s.destroy();
    for (const t of this.foto.values()) t.destroy(true);
  }
}

export async function creaCitta(el: HTMLElement): Promise<Vista> {
  const app = new Application();
  await app.init({ preference: "webgl", antialias: true, resolution: Math.min(2, devicePixelRatio || 1), autoDensity: true, background: "#6cc3c9", resizeTo: el, autoStart: false, sharedTicker: false });
  await document.fonts.load('800 14px "Grandstander Variable"').catch(() => {});
  app.ticker.stop();
  const cv = app.canvas;
  cv.setAttribute("role", "img");
  cv.setAttribute("aria-label", "La città vista dall'alto");
  cv.tabIndex = 0;
  const bolle = document.createElement("div");
  bolle.className = "bolle";
  el.append(cv, bolle);

  const mondo = new Container();
  app.stage.addChild(mondo);
  // Schiuma e ombra dell'isola sul mare
  const acqua = new Graphics();
  mondo.addChild(acqua);
  const terra = new Sprite(tela(RIQUADRO.w, RIQUADRO.h, devicePixelRatio > 1.4 ? 1.7 : 1.35, (c) => {
    c.translate(-RIQUADRO.x, -RIQUADRO.y);
    disegnaTerreno(c);
  }));
  terra.scale.set(RIQUADRO.w / terra.texture.width);
  terra.position.set(RIQUADRO.x, RIQUADRO.y);
  mondo.addChild(terra);
  const corpi = new Container({ sortableChildren: true });
  const aloni = new Container();
  mondo.addChild(corpi, aloni);

  interface Corpo {
    e: Edificio;
    s: Sprite;
    luci: Sprite | null;
  }
  let livelloCasa = -1;
  const faiCorpo = (e: Edificio, casa = 0): Corpo => {
    const q = ingombro(e), [ox, oy] = iso(e.x, e.y);
    const fai = (strato: "base" | "luci") => {
      const s = new Sprite(tela(q.w, q.h, RES, (c) => {
        c.translate(-q.x - ox, -q.y - oy);
        disegnaEdificio(c, e, strato, casa);
      }));
      s.scale.set(1 / RES);
      s.position.set(ox + q.x, oy + q.y);
      s.zIndex = e.x + e.y + e.lato + (strato === "luci" ? 0.001 : 0);
      corpi.addChild(s);
      return s;
    };
    const haLuci = !["albero", "cespuglio", "panchina", "fontana"].includes(e.tipo);
    return { e, s: fai("base"), luci: haLuci ? fai("luci") : null };
  };
  // Alberi e cespugli uguali condividono la texture.
  const condivise = new Map<string, Texture>();
  const corpiFatti: Corpo[] = EDIFICI.filter((e) => e.tipo !== "casa").map((e) => {
    const k = `${e.tipo}${e.v}`;
    if (!["albero", "cespuglio", "panchina"].includes(e.tipo)) return faiCorpo(e);
    const q = ingombro(e), [ox, oy] = iso(e.x, e.y);
    let t = condivise.get(k);
    if (!t) condivise.set(k, (t = tela(q.w, q.h, RES, (c) => { c.translate(-q.x - ox, -q.y - oy); disegnaEdificio(c, e); })));
    const s = new Sprite(t);
    s.scale.set(1 / RES);
    s.position.set(ox + q.x, oy + q.y);
    s.zIndex = e.x + e.y + e.lato;
    corpi.addChild(s);
    return { e, s, luci: null };
  });
  const casaE = EDIFICI.find((e) => e.tipo === "casa")!;
  let casaCorpo: Corpo | null = null;
  // Porte del campo
  const cam = isolatoDi("campo");
  const porte = [cam.x + 0.3, cam.x + 4.7].map((x) => {
    const [ox, oy] = iso(x, cam.y + 2.5);
    const s = new Sprite(tela(80, 90, RES, (c) => { c.translate(40 - ox, 60 - oy); disegnaPorta(c, x, cam.y + 1.9, cam.y + 3.1); }));
    s.scale.set(1 / RES);
    s.position.set(ox - 40, oy - 60);
    s.zIndex = x + cam.y + 2.5;
    corpi.addChild(s);
    return s;
  });

  const alone = tela(128, 128, 1, (c) => {
    const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, "rgba(255, 220, 130, .75)");
    g.addColorStop(0.4, "rgba(255, 200, 110, .28)");
    g.addColorStop(1, "rgba(255, 190, 90, 0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  for (const e of EDIFICI.filter((x) => x.tipo === "lampione")) {
    const [x, y] = iso(e.x + 0.1, e.y + 0.1);
    for (const [dy, k, ky] of [[-46, 0.62, 0.62], [2, 1.15, 0.58]] as const) {
      const s = new Sprite(alone);
      s.anchor.set(0.5);
      s.position.set(x, y + dy);
      s.scale.set(k, ky);
      s.blendMode = "add";
      aloni.addChild(s);
    }
  }

  // Zampilli e fumo dei camini
  const vivo = new Graphics();
  vivo.zIndex = 999;
  corpi.addChild(vivo);
  const font = EDIFICI.find((e) => e.tipo === "fontana")!, rist = EDIFICI.find((e) => e.tipo === "ristorante")!;
  vivo.zIndex = font.x + font.y + font.lato + 0.01;
  const fumo = new Graphics();
  fumo.zIndex = 998;
  corpi.addChild(fumo);

  // La scena recitata dal protagonista e da chi è con lui
  const SW = 360, SH = 290, SR = Math.min(2, Math.max(1.2, (devicePixelRatio || 1) * 0.9));
  const scenaCv = document.createElement("canvas");
  scenaCv.width = SW * SR;
  scenaCv.height = SH * SR;
  const sctx = scenaCv.getContext("2d")!;
  const scenaTex = Texture.from(scenaCv);
  const scena = new Sprite(scenaTex);
  scena.anchor.set(0.5, (SH - 30) / SH);
  scena.scale.set((SCALA * 1.12) / SR);
  scena.visible = false;
  corpi.addChild(scena);

  // Segnaposto sopra al mio pelosetto
  const segno = new Graphics().poly([-9, -14, 9, -14, 0, 0]).fill("#e4572e").stroke({ color: "#fff6e2", width: 2.5 });
  segno.zIndex = 1000;
  corpi.addChild(segno);

  // ───── Telecamera
  let zoom = 1, spinta = 1, cx = 0, cy = 0, segue = true, margine = 0, primo = true, largo = 0;
  let mx = 0, my = 0;
  const limiti = () => {
    const [l] = iso(0, LATO), [r] = iso(LATO, 0), b = iso(LATO, LATO)[1];
    cx = Math.min(r, Math.max(l, cx));
    cy = Math.min(b, Math.max(0, cy));
  };
  const zoomIniziale = () => Math.min(1.7, Math.max(0.95, Math.min(app.screen.width / 390, app.screen.height / 560)));

  const fantocci = new Map<string, Fantoccio>();
  let firma = "";
  const vista: Vista = {
    onTocca: () => {},
    trova(subito) {
      segue = true;
      zoom = Math.max(zoom, zoomIniziale());
      if (subito) primo = true;
    },
    zoom(k) {
      zoom = Math.min(Z_MAX, Math.max(Z_MIN, zoom * k));
    },
    margine(px) {
      margine = px;
    },
    rinfresca() {
      firma = "";
    },
    aggiorna(s, o, tempo, dt) {
      disegna(s, o, tempo, dt);
    },
    distruggi() {
      osserva.disconnect();
      for (const f of fantocci.values()) f.distruggi();
      app.destroy({ removeView: true }, { children: true, texture: true, textureSource: true });
      bolle.remove();
    },
  };

  const osserva = new ResizeObserver(() => app.resize());
  osserva.observe(el);

  let orologio = 0;
  const bollaDi = new Map<string, HTMLDivElement>();

  function disegna(s: Stato, o: Orario, tempo: number, dt: number) {
    orologio += dt;
    const fermo = riduciMoto();
    const f = `${s.io.dna.seme}|${s.giorno}|${s.indossa}|${s.compagni.map((c) => c.id + c.dna.seme)}|${s.casa.livello}`;
    if (f !== firma) {
      firma = f;
      for (const x of fantocci.values()) x.distruggi();
      fantocci.clear();
      for (const p of [s.io, ...s.compagni]) {
        const mio = p === s.io;
        const x = new Fantoccio(p.id, p, mio ? faseCrescita(s.giorno) : 1 + (p.dna.seme % 2), mio ? s.indossa : []);
        fantocci.set(p.id, x);
        corpi.addChild(x.s);
      }
      if (livelloCasa !== s.casa.livello) {
        for (const x of [casaCorpo?.s, casaCorpo?.luci]) x?.destroy({ texture: true, textureSource: true });
        casaCorpo = faiCorpo(casaE, s.casa.livello);
        livelloCasa = s.casa.livello;
      }
    }

    // Luce del giorno
    const luce = o.luce(tempo);
    const tinta = sfuma(ORE, luce), notte = Math.min(1, Math.max(0, (luce - 0.76) / 0.12));
    app.renderer.background.color = sfuma(MARE, luce);
    terra.tint = tinta;
    // I pelosetti restano leggibili anche al buio.
    const tintaPet = notte > 0 ? sfuma([[0, "#ffffff"], [1, "#b9b6dc"]], notte) : 0xffffff;
    const tutti = casaCorpo ? [...corpiFatti, casaCorpo] : corpiFatti;
    for (const c of tutti) {
      c.s.tint = tinta;
      if (c.luci) {
        c.luci.visible = notte > 0;
        c.luci.alpha = notte * c.s.alpha;
      }
    }
    for (const p of porte) p.tint = tinta;
    aloni.visible = notte > 0;
    aloni.alpha = notte;

    // Acqua e fumo
    const q = fermo ? 0.4 : orologio;
    acqua.clear();
    const [ax] = iso(-BORDO, LATO + BORDO), [, by] = iso(LATO + BORDO, LATO + BORDO), [rx] = iso(LATO + BORDO, -BORDO), [, ty] = iso(-BORDO, -BORDO), my0 = iso(-BORDO, LATO + BORDO)[1];
    for (const [k, a] of [[16 + Math.sin(q * 1.1) * 3, 0.3], [34 + Math.sin(q * 1.1 + 1) * 4, 0.16]] as const)
      acqua.poly([ax - k * 2, my0 + 38, 0, ty + 38 - k, rx + k * 2, my0 + 38, 0, by + 38 + k]).fill({ color: 0xffffff, alpha: a });
    vivo.clear();
    const [fx, fy] = iso(font.x + font.lato / 2, font.y + font.lato / 2);
    for (let i = 0; i < 14; i++) {
      const k = (q * 0.9 + i / 14) % 1, a = (i * 2.4) % 6.28, r = k * 26;
      vivo.circle(fx + Math.cos(a) * r, fy - 38 - Math.sin(k * 3.14) * 20 + k * 26 + Math.sin(a) * r * 0.5, 2.4 - k).fill({ color: 0xe9fbff, alpha: 0.9 });
    }
    vivo.tint = tinta;
    fumo.clear();
    const [ux, uy] = iso(rist.x + 0.95, rist.y + 2.15);
    for (let i = 0; i < 5; i++) {
      const k = (q * 0.32 + i / 5) % 1;
      fumo.circle(ux + Math.sin(k * 5 + i) * 5 + k * 10, uy - 90 - k * 46, 4 + k * 8).fill({ color: 0xfffaf0, alpha: 0.6 * (1 - k) });
    }

    // Pelosetti
    const figure = o.tutti(tempo);
    const attiva = o.scena(tempo);
    const inScena = attiva ? new Set(["io", ...attiva.evento.altri]) : null;
    let io = figure[0]!;
    const usate = new Set<string>();
    for (const g of figure) {
      const v = fantocci.get(g.id);
      if (!v) continue;
      const [x, y] = iso(g.x, g.y);
      const recita = !!inScena?.has(g.id);
      v.s.visible = !recita;
      v.s.tint = tintaPet;
      const respiro = g.passo === null && !fermo ? Math.sin(orologio * 2.2 + (hash(g.id) % 7)) * 0.012 : 0;
      const sx = g.dx - g.dy, sy = g.dx + g.dy;
      v.mostra(g.espressione, g.passo, sx < -0.1, g.passo !== null && sy < -0.1, g.passo === null && (tempo + orologio + (hash(g.id) % 40) / 10) % 3.4 > 3.25);
      v.s.scale.y = SCALA * (1 + respiro);
      v.s.position.set(x, y);
      v.s.zIndex = g.x + g.y;
      if (g.id === "io") io = g;
      if (g.fumetto && (g.id === "io" || !recita)) usate.add(g.id);
    }
    const [ix, iy] = iso(io.x, io.y);
    scena.visible = !!attiva;
    if (attiva) {
      const e = attiva.evento;
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.clearRect(0, 0, scenaCv.width, scenaCv.height);
      sctx.setTransform(SR, 0, 0, SR, (SW / 2) * SR, (SH - 30) * SR);
      const attore = (p: Pelosetto) => ({ dna: p.dna, fase: p === s.io ? faseCrescita(s.giorno) : 1 + (p.dna.seme % 2), indossa: p === s.io ? s.indossa : [] });
      disegnaAzione(sctx, {
        azione: e.azione, tipo: e.tipo, espressione: e.espressione, io: attore(s.io),
        altri: e.altri.map((id) => s.compagni.find((c) => c.id === id)).filter((c) => !!c).map(attore),
        t: fermo ? 2.4 : tempo - attiva.t0, durata: attiva.t1 - attiva.t0, seme: hash(e.id, s.seme),
      });
      scenaTex.source.update();
      scena.position.set(ix, iy);
      scena.zIndex = io.x + io.y + 0.4;
      scena.tint = tintaPet;
    }
    segno.position.set(ix, iy - 118 * SCALA * TAGLIA[faseCrescita(s.giorno)]! - 10 + (fermo ? 0 : Math.sin(orologio * 4) * 2.5));
    segno.visible = !attiva;

    // Ciò che copre il mio pelosetto diventa trasparente.
    for (const c of tutti) {
      const davanti = c.s.zIndex > io.x + io.y;
      const b = ingombro(c.e), [ox, oy] = iso(c.e.x, c.e.y);
      const copre = davanti && c.e.lato >= 0.6 && ix > ox + b.x + 6 && ix < ox - b.x - 6 && iy - 22 > oy + b.y + 12 && iy - 22 < oy + b.h + b.y;
      const meta = copre ? 0.38 : 1;
      c.s.alpha += (meta - c.s.alpha) * (primo ? 1 : Math.min(1, dt * 6));
    }

    // Telecamera
    const w = app.screen.width, h = app.screen.height;
    if (primo) zoom = zoomIniziale();
    if (segue) {
      const k = primo ? 1 : Math.min(1, dt * 4);
      cx += (ix - cx) * k;
      cy += (iy - 26 - cy) * k;
    }
    limiti();
    largo = w;
    // Il centro utile è tra la barra in alto e il pannello in basso.
    const barra = w === innerWidth ? 62 : 0;
    const sotto = barra ? (margine ? margine + 68 : 210) : 90;
    const vy = barra + Math.max(40, (h - barra - sotto) / 2);
    // Quando succede qualcosa ci si avvicina un poco.
    const vuole = attiva && segue ? Math.max(1, Math.min(1.38, 2.1 / zoom)) : 1;
    spinta += (vuole - spinta) * (primo || fermo ? 1 : Math.min(1, dt * 3.5));
    const z = zoom * spinta;
    const mt = Math.round((w / 2 - cx * z) * 2) / 2, nt = Math.round((vy - cy * z) * 2) / 2;
    mx = mt;
    my = primo || !segue ? nt : my + (nt - my) * Math.min(1, dt * 10);
    mondo.scale.set(z);
    mondo.position.set(mx, my);
    primo = false;

    // Fumetti in HTML: testo nitido e leggibile a ogni zoom.
    for (const [id, b] of bollaDi) if (!usate.has(id)) {
      b.remove();
      bollaDi.delete(id);
    }
    for (const g of figure) if (usate.has(g.id) && (g.id === "io" || zoom > 0.75 && !(attiva && g.id !== "io" && !inScena!.has(g.id)))) {
      let b = bollaDi.get(g.id);
      if (!b) {
        b = document.createElement("div");
        b.className = g.id === "io" ? "bolla mia" : "bolla";
        bolle.append(b);
        bollaDi.set(g.id, b);
      }
      if (b.textContent !== g.fumetto) b.textContent = g.fumetto!;
      const [x, y] = iso(g.x, g.y);
      const su = (g.id === "io" && attiva ? 128 : 118) * SCALA * z;
      const px = Math.min(w - 90, Math.max(90, mx + x * z)), py = my + y * z - su;
      b.style.transform = `translate(${px}px, ${Math.max(barra + 50, py)}px) translate(-50%, -100%)`;
      b.style.visibility = py > h || mx + x * z < -30 || mx + x * z > w + 30 ? "hidden" : "visible";
    }
    app.render();
  }

  // ───── Gesti
  const dita = new Map<number, { x: number; y: number }>();
  let mosso = 0, giu = 0, ultimoStato: { figure: () => ReturnType<Orario["tutti"]> } | null = null;
  const aggiornaVera = vista.aggiorna;
  vista.aggiorna = (s, o, t, dt) => {
    ultimoStato = { figure: () => o.tutti(t) };
    aggiornaVera(s, o, t, dt);
  };
  const pos = (e: PointerEvent | WheelEvent) => {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const scala = (k: number, x: number, y: number) => {
    const z = Math.min(Z_MAX, Math.max(Z_MIN, zoom * k));
    const wx = (x - mx) / mondo.scale.x, wy = (y - my) / mondo.scale.x;
    // Il punto sotto le dita resta fermo.
    cx += (wx - cx) * (1 - zoom / z);
    cy += (wy - cy) * (1 - zoom / z);
    zoom = z;
  };
  cv.addEventListener("pointerdown", (e) => {
    cv.setPointerCapture(e.pointerId);
    dita.set(e.pointerId, pos(e));
    if (dita.size === 1) {
      mosso = 0;
      giu = performance.now();
    }
  });
  cv.addEventListener("pointermove", (e) => {
    const p = dita.get(e.pointerId);
    if (!p) return;
    const n = pos(e);
    if (dita.size === 2) {
      const [a, b] = [...dita.entries()].map(([id, v]) => (id === e.pointerId ? n : v)) as [typeof n, typeof n];
      const [c, d] = [...dita.values()] as [typeof n, typeof n];
      scala(Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, Math.hypot(c.x - d.x, c.y - d.y)), (a.x + b.x) / 2, (a.y + b.y) / 2);
      cx -= (n.x - p.x) / 2 / zoom;
      cy -= (n.y - p.y) / 2 / zoom;
      mosso = 99;
    } else {
      mosso += Math.hypot(n.x - p.x, n.y - p.y);
      if (mosso > 7) {
        segue = false;
        cx -= (n.x - p.x) / zoom;
        cy -= (n.y - p.y) / zoom;
      }
    }
    dita.set(e.pointerId, n);
  });
  const su = (e: PointerEvent) => {
    const p = dita.get(e.pointerId);
    dita.delete(e.pointerId);
    if (p && e.type === "pointerup" && mosso <= 7 && performance.now() - giu < 600) tocca(p.x, p.y);
  };
  cv.addEventListener("pointerup", su);
  cv.addEventListener("pointercancel", su);
  cv.addEventListener("wheel", (e) => {
    e.preventDefault();
    const p = pos(e);
    if (!segue) scala(Math.exp(-e.deltaY * 0.0014), p.x, p.y);
    else zoom = Math.min(Z_MAX, Math.max(Z_MIN, zoom * Math.exp(-e.deltaY * 0.0014)));
  }, { passive: false });
  cv.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key];
    if (d) {
      segue = false;
      cx += d[0]! / zoom;
      cy += d[1]! / zoom;
    } else if (e.key === "+") vista.zoom(1.2);
    else if (e.key === "-") vista.zoom(1 / 1.2);
    else if (e.key === "Enter") tocca(largo / 2, my + cy * mondo.scale.x);
    else return;
    e.preventDefault();
  });

  function tocca(px: number, py: number) {
    const x = (px - mx) / mondo.scale.x, y = (py - my) / mondo.scale.x;
    const vicino = (ultimoStato?.figure() ?? [])
      .map((g) => { const [a, b] = iso(g.x, g.y); return { id: g.id, d: Math.hypot(x - a, (y - (b - 20)) * 0.85) }; })
      .sort((a, b) => a.d - b.d)[0];
    if (vicino && vicino.d < Math.max(24, 22 / zoom)) return vista.onTocca({ tipo: "compagno", id: vicino.id });
    // Prima gli edifici davanti, poi il terreno dell'isolato.
    const colpiti = EDIFICI.filter((e) => e.luogo).filter((e) => {
      const [a, b] = iso(e.x + e.lato / 2, e.y + e.lato / 2);
      return Math.abs(x - a) < e.lato * TX * 0.92 && y > b - e.lato * TY - 56 && y < b + e.lato * TY - Math.abs(x - a) / 2;
    }).sort((a, b) => b.x + b.y - a.x - a.y);
    if (colpiti[0]) return vista.onTocca({ tipo: "luogo", id: colpiti[0].luogo! });
    const [gx, gy] = daIso(x, y);
    const isolato = ISOLATI_MAPPA.find((i) => gx >= i.x && gx < i.x + 5 && gy >= i.y && gy < i.y + 5);
    if (isolato && isolato.tipo in NOME_LUOGO) vista.onTocca({ tipo: "luogo", id: isolato.tipo as LuogoId });
  }
  return vista;
}
