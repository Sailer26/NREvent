/** Dal film al file: WebCodecs dove si può, altrimenti la registrazione del browser. */
import type { Film } from "./film";
import { FPS } from "./regia";

export interface FileVideo {
  blob: Blob;
  estensione: string;
  formato: string;
  muto: boolean;
}
export class Annullato extends Error {}
export class Impossibile extends Error {}

export interface Opzioni {
  progresso: (p: number, reale: boolean) => void;
  segnale: AbortSignal;
}

const controlla = (s: AbortSignal) => {
  if (s.aborted) throw new Annullato();
};

export async function esporta(film: Film, audio: AudioBuffer | null, o: Opzioni): Promise<FileVideo> {
  await document.fonts.load('800 60px "Grandstander Variable"').catch(() => {});
  let motivo: unknown;
  for (const via of [conCodec, registrando]) {
    try {
      const f = await via(film, audio, o);
      if (f) return f;
    } catch (e) {
      if (e instanceof Annullato || o.segnale.aborted) throw new Annullato();
      motivo = e;
      console.info("Esportazione: provo un'altra strada.", e);
    }
  }
  if (motivo) throw motivo;
  throw new Impossibile();
}

const tela = (w: number) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = (w * 16) / 9;
  return cv;
};

async function conCodec(film: Film, audio: AudioBuffer | null, { progresso, segnale }: Opzioni): Promise<FileVideo | null> {
  if (typeof VideoEncoder === "undefined") return null;
  const mb = await import("mediabunny");
  let largo = 0;
  for (const w of [1080, 720]) if (!largo && (await mb.canEncodeVideo("avc", { width: w, height: (w * 16) / 9, bitrate: 6e6 }))) largo = w;
  if (!largo) return null;
  if (audio && !(await mb.canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: audio.sampleRate, bitrate: 128000 }))) {
    // Il browser non sa scrivere AAC: ci pensa il codificatore incluso nel gioco.
    (await import("@mediabunny/aac-encoder")).registerAacEncoder();
  }
  controlla(segnale);
  const cv = tela(largo), c = cv.getContext("2d", { alpha: false })!;
  const uscita = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }), target: new mb.BufferTarget() });
  const video = new mb.CanvasSource(cv, { codec: "avc", bitrate: largo === 1080 ? 6e6 : 4e6, keyFrameInterval: 2 });
  uscita.addVideoTrack(video, { frameRate: FPS });
  const suono = audio ? new mb.AudioBufferSource({ codec: "aac", bitrate: 128000 }) : null;
  if (suono) uscita.addAudioTrack(suono);
  try {
    await uscita.start();
    if (suono) {
      await suono.add(audio!);
      suono.close();
    }
    const n = Math.round(film.durata * FPS);
    for (let i = 0; i < n; i++) {
      controlla(segnale);
      film.disegna(c, i / FPS, largo);
      await video.add(i / FPS, 1 / FPS);
      if (i % 5 === 0) {
        progresso(i / n, false);
        // Lascia respirare l'interfaccia: serve anche al pulsante Annulla.
        await new Promise((r) => setTimeout(r));
      }
    }
    await uscita.finalize();
  } catch (e) {
    if (uscita.state !== "finalized" && uscita.state !== "canceled") await uscita.cancel().catch(() => {});
    throw e;
  }
  return { blob: new Blob([uscita.target.buffer!], { type: "video/mp4" }), estensione: "mp4", formato: "MP4", muto: !audio };
}

const FORMATI = [
  "video/mp4;codecs=avc1.42E028,mp4a.40.2", "video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4",
];

async function registrando(film: Film, audio: AudioBuffer | null, { progresso, segnale }: Opzioni): Promise<FileVideo | null> {
  const cv = tela(720);
  if (typeof MediaRecorder === "undefined" || !cv.captureStream) return null;
  const mime = FORMATI.find((m) => MediaRecorder.isTypeSupported(m));
  if (!mime) return null;
  const c = cv.getContext("2d", { alpha: false })!;
  film.disegna(c, 0, 720);
  const flusso = cv.captureStream(FPS);
  const ac = audio ? new AudioContext() : null;
  let fonte: AudioBufferSourceNode | null = null;
  if (ac && audio) {
    await ac.resume();
    const d = ac.createMediaStreamDestination();
    fonte = ac.createBufferSource();
    fonte.buffer = audio;
    fonte.connect(d);
    for (const t of d.stream.getAudioTracks()) flusso.addTrack(t);
  }
  const reg = new MediaRecorder(flusso, { mimeType: mime, videoBitsPerSecond: 6e6 });
  const pezzi: Blob[] = [];
  reg.ondataavailable = (e) => { if (e.data.size) pezzi.push(e.data); };
  try {
    await new Promise<void>((ok, no) => {
      reg.onerror = () => no(new Error("registrazione interrotta"));
      reg.onstop = () => ok();
      reg.start(500);
      fonte?.start();
      const t0 = performance.now();
      const giro = () => {
        if (reg.state === "inactive") return;
        if (segnale.aborted) return reg.stop();
        const t = (performance.now() - t0) / 1000;
        film.disegna(c, Math.min(t, film.durata - 0.01), 720);
        progresso(Math.min(1, t / film.durata), true);
        if (t >= film.durata) reg.stop();
        else requestAnimationFrame(giro);
      };
      giro();
    });
    controlla(segnale);
  } finally {
    for (const t of flusso.getTracks()) t.stop();
    void ac?.close();
  }
  // L'estensione segue il formato vero, non quello sperato.
  const vero = (reg.mimeType || mime).split(";")[0]!;
  const mp4 = vero === "video/mp4";
  if (!pezzi.length) throw new Error("registrazione vuota");
  return { blob: new Blob(pezzi, { type: vero }), estensione: mp4 ? "mp4" : "webm", formato: mp4 ? "MP4" : "WebM", muto: !audio };
}
