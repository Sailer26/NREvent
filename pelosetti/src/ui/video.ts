import { T } from "../data/interfaccia";
import { riempi } from "../sim/testo";
import type { Ricordo } from "../sim/tipi";
import { Annullato, esporta, Impossibile, type FileVideo } from "../video/esporta";
import { Film } from "../video/film";
import { sonoro } from "../video/musica";
import type { App } from "./app";
import { bottone, h, icona, numero, svuota } from "./dom";
import { nomeFile, scaricaFile } from "./impostazioni";
import { testata } from "./scheda";
import { contesto } from "./suoni";
import { tela } from "./tele";

let guardato: number | null = null;
/** Il lettore vive tra un ridisegno e l'altro: riproduzione ed esportazione non si interrompono. */
let attuale: { chiave: string; el: HTMLElement; ferma: () => void } | null = null;

export function pannelloVideo(app: App): HTMLElement {
  // Durante il giorno il ricordo di oggi non esiste ancora: niente anticipazioni.
  const l = app.noto.ricordi;
  if (!l.length) return h("div", { style: "display:grid;gap:14px" }, testata(app, T.video.titolo), h("p", { class: "scheda" }, T.video.vuoto));
  const r = l.find((x) => x.giorno === guardato) ?? l[0]!;
  return h("div", { style: "display:grid;gap:14px" }, testata(app, `${T.video.titolo}, ${riempi(T.giorno, { n: r.giorno }).toLowerCase()}`),
    lettore(app, r),
    l.length > 1 && h("section", { class: "scheda" }, h("h3", null, T.video.archivio), h("div", { class: "archivio" }, l.map((x) =>
      h("button", { type: "button", "aria-pressed": x === r, "data-id": `video-${x.giorno}`, onclick: () => { guardato = x.giorno; app.disegna(true); app.inCima(); } },
        miniatura(x), h("span", null, riempi(T.giorno, { n: x.giorno })))))));
}
export const guardaGiorno = (n: number | null) => { guardato = n; };

const minime = new Map<number, HTMLCanvasElement>();
function miniatura(r: Ricordo): HTMLCanvasElement {
  let el = minime.get(r.seme);
  if (!el) {
    const t = tela(81, 144);
    const f = new Film(r);
    // Il finale è diverso ogni sera e non richiede lo sfondo della città.
    f.disegna(t.ctx, f.copione.quadri.at(-1)!.t0 + 1.3, 81);
    f.libera();
    el = t.el;
    el.setAttribute("role", "presentation");
    minime.set(r.seme, el);
  }
  return el;
}

export function lettore(app: App, r: Ricordo): HTMLElement {
  const chiave = `${r.seme}`;
  if (attuale?.chiave === chiave) return attuale.el;
  attuale?.ferma();
  const film = new Film(r);
  const largo = Math.round(Math.min(270, Math.max(190, innerHeight * 0.29))), alto = Math.round((largo * 16) / 9);
  const { el: cv, ctx } = tela(largo, alto, "film");
  cv.setAttribute("role", "img");
  cv.setAttribute("aria-label", `${r.attori[0]!.nome}, ${riempi(T.giorno, { n: r.giorno })}. ${film.copione.quadri.flatMap((q) => (q.tipo === "scena" ? [q.evento.testo] : [])).join(" ")}`);
  let t = 0, va = false, fonte: AudioBufferSourceNode | null = null, ultimo = 0, turno = 0;
  const avanzo = h("i");
  const tasto = h("button", { type: "button", class: "play", "data-id": "guarda", onclick: () => (va ? pausa() : void parti()) });
  const mostraTasto = () => {
    const nome = va ? T.video.pausa : t > 0 ? T.video.riguarda : T.video.guarda;
    tasto.setAttribute("aria-label", nome);
    tasto.classList.toggle("va", va);
    svuota(tasto, h("span", { class: "tondo" }, icona(va ? "pausa" : "play")));
  };
  const disegna = () => {
    film.disegna(ctx, t || 0.9, largo);
    avanzo.style.width = `${(t / film.durata) * 100}%`;
  };
  const pausa = () => {
    va = false;
    turno++;
    fonte?.stop();
    fonte = null;
    app.silenzio(false);
    mostraTasto();
  };
  const parti = async () => {
    const mio = ++turno;
    va = true;
    if (t >= film.durata - 0.05) t = 0;
    mostraTasto();
    app.silenzio(true);
    const { musica, effetti } = app.salva!.audio;
    const ac = musica || effetti ? contesto() : null;
    if (ac) {
      try {
        const b = await sonoro(r, film.copione, musica, effetti);
        if (mio !== turno) return;
        fonte = ac.createBufferSource();
        fonte.buffer = b;
        fonte.connect(ac.destination);
        fonte.start(0, t);
      } catch {
        fonte = null; // Senza audio il video si capisce lo stesso.
      }
    }
    ultimo = performance.now();
    const giro = (ora: number) => {
      if (!va || mio !== turno) return;
      if (!cv.isConnected) return pausa();
      t = Math.min(film.durata, t + (ora - ultimo) / 1000);
      ultimo = ora;
      disegna();
      if (t >= film.durata) {
        t = 0;
        pausa();
        disegna();
      } else requestAnimationFrame(giro);
    };
    requestAnimationFrame(giro);
  };
  mostraTasto();
  disegna();
  void document.fonts.load('800 60px "Grandstander Variable"').then(() => { if (!va) disegna(); });

  // ───── Cosa farne
  const zona = h("div", { class: "scheda", "aria-live": "polite" });
  let file: FileVideo | null = null, stop: AbortController | null = null;
  const nome = () => `${nomeFile(r.attori[0]!.nome)}-giorno-${r.giorno}.${file!.estensione}`;
  const scelta = (nota?: string) => svuota(zona, h("h3", null, T.video.tuo), nota && h("p", { "data-id": "nota-video" }, nota),
    file?.muto && h("p", { class: "tenue" }, T.video.muto),
    bottone(T.video.tieni, () => scelta(T.video.tenuto), { tipo: "verde largo", icona: "segnalibro", id: "tieni" }),
    bottone(T.video.pubblica, () => void prepara("condividi"), { tipo: "largo", icona: "condividi", id: "pubblica" }),
    bottone(T.video.salva, () => void prepara("salva"), { tipo: "largo", icona: "scarica", id: "salva-video" }));
  const salva = () => scaricaFile(file!.blob, nome());
  const prepara = async (poi: "condividi" | "salva") => {
    if (!file) {
      pausa();
      stop = new AbortController();
      const barra = h("i"), testo = h("p", { "aria-live": "off" }, riempi(T.video.preparo, { n: 0 }));
      svuota(zona, testo, h("div", { class: "metro" }, barra), bottone(T.annulla, () => stop!.abort(), { tipo: "largo", id: "annulla-video" }));
      try {
        const audio = await sonoro(r, film.copione).catch(() => null);
        file = await esporta(film, audio, { segnale: stop.signal, progresso: (p, reale) => {
          const n = Math.round(p * 100);
          barra.style.width = `${n}%`;
          testo.textContent = riempi(reale ? T.video.preparoReale : T.video.preparo, { n });
        } });
      } catch (e) {
        if (e instanceof Annullato) return scelta(T.video.annullato);
        if (e instanceof Impossibile) return scelta(T.video.impossibile);
        console.warn(e);
        return scelta(T.video.erroreFile);
      }
    }
    const pronto = riempi(T.video.pronto, { formato: file.formato, mb: numero(Math.round((file.blob.size / 1e6) * 10) / 10) });
    if (poi === "salva") {
      salva();
      return scelta(`${pronto} ${T.video.salvato}`);
    }
    const f = new File([file.blob], nome(), { type: file.blob.type });
    if (!navigator.canShare?.({ files: [f] })) {
      salva();
      return scelta(riempi(T.video.comeCaricare, { file: nome() }));
    }
    // Il telefono apre il menu solo in risposta a un tocco: serve un secondo pulsante.
    svuota(zona, h("p", null, pronto), bottone(T.video.apriMenu, async () => {
      try {
        await navigator.share({ files: [f] });
        scelta(T.video.menuAperto);
      } catch (e) {
        if ((e as Error).name === "AbortError") return scelta(T.video.nonCondiviso);
        salva();
        scelta(riempi(T.video.comeCaricare, { file: nome() }));
      }
    }, { tipo: "forte largo", icona: "condividi", id: "apri-menu" }), bottone(T.annulla, () => scelta(T.video.nonCondiviso), { tipo: "largo" }));
  };
  scelta();
  const el = h("div", { style: "display:grid;gap:14px" },
    h("div", { class: "cornice" }, h("div", { class: "schermo", style: `width:${largo}px;height:${alto}px` }, cv, tasto, h("div", { class: "avanzo" }, avanzo))), zona);
  attuale = { chiave, el, ferma: () => { stop?.abort(); if (va) pausa(); film.libera(); } };
  return el;
}
