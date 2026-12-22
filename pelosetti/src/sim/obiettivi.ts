import { OBIETTIVI, type ObiettivoDef } from "../data/obiettivi";
import { ART_CASA, NOME_ABILITA } from "../data/testi";
import { LUOGO_DI } from "./abilita";
import { prossimaCasa } from "./economia";
import { chiuso, specialeOggi } from "./speciali";
import { rng, scegli, scegliPesato, type Rng } from "./rng";
import { riempi } from "./testo";
import { ABILITA, ASSI, type Abilita, type LuogoId, type Obiettivo, type Pelosetto, type Prova, type Stato } from "./tipi";

interface Contesto {
  altro?: Pelosetto;
  abilita?: Abilita;
}

const conosciuti = (s: Stato, f: (punti: number, c: Pelosetto) => boolean) =>
  s.compagni.filter((c) => s.relazioni[c.id]!.incontrato && f(s.relazioni[c.id]!.punti, c));

/** Restituisce null se la situazione richiesta oggi non c'è. */
function situazione(s: Stato, d: ObiettivoDef, r: Rng): Contesto | null {
  const io = s.io;
  const uno = (lista: Pelosetto[]): Contesto | null => (lista.length ? { altro: scegli(r, lista) } : null);
  const rel = (c: Pelosetto) => s.relazioni[c.id]!;
  switch (d.serve) {
    case undefined: return {};
    case "nemico": return uno(conosciuti(s, (p) => p < -15));
    case "amico": return uno(conosciuti(s, (p) => p >= 25));
    case "conoscente": return uno(conosciuti(s, (p) => p >= -15 && p < 25));
    case "sconosciuto": return uno(s.compagni.filter((c) => !rel(c).incontrato));
    case "trascurato": return uno(conosciuti(s, (p, c) => p >= 25 && s.giorno - rel(c).ultimoContatto >= 3));
    case "litigio": return uno(conosciuti(s, (_, c) => s.giorno - rel(c).ultimoLitigio <= 3));
    case "abilitaNuova": {
      const n = ABILITA.filter((a) => io.abilita[a].livello === 0 && io.abilita[a].exp === 0);
      return n.length ? { abilita: scegli(r, n) } : null;
    }
    case "insegnante": {
      const coppie = ABILITA.filter((a) => io.difficili.includes(a) && !io.abilita[a].insegnata).flatMap((abilita) =>
        conosciuti(s, (p, c) => p >= 25 && c.abilita[abilita].livello > io.abilita[abilita].livello).map((altro) => ({ abilita, altro })));
      return coppie.length ? scegli(r, coppie) : null;
    }
    case "pocheMonete": return s.monete < 60 && prossimaCasa(s) ? {} : null;
    case "umoreBasso": return s.umore.valore <= -12 ? {} : null;
    case "energiaBassa": return s.energia < 45 ? {} : null;
    case "casaVicina": return prossimaCasa(s)?.manca === "costruzione" ? {} : null;
    case "cattivaFama": return s.reputazione < 40 ? {} : null;
  }
}

const adatto = (s: Stato, d: ObiettivoDef) =>
  ASSI.every((a) => (d.min?.[a] === undefined || s.io.carattere[a] >= d.min[a]) && (d.max?.[a] === undefined || s.io.carattere[a] <= d.max[a])) &&
  (!d.tratto || s.io.tratti.includes(d.tratto));

/** Tre obiettivi possibili oggi, diversi tra loro per testo, luogo e tipo di prova quando si può. */
export function proponiObiettivi(s: Stato, abitudine: (c: Pelosetto) => LuogoId): Obiettivo[] {
  const r = rng(s.seme, s.giorno, "obiettivi");
  const possibili: { o: Obiettivo; peso: number }[] = [];
  for (const d of OBIETTIVI) {
    if (!adatto(s, d)) continue;
    const c = situazione(s, d, r);
    if (!c) continue;
    let prova: Prova;
    if (d.prova.tipo === "abilita") {
      const a = d.prova.abilita === "nuova" || d.prova.abilita === "difficile" ? c.abilita! : d.prova.abilita;
      c.abilita = a;
      prova = { tipo: "abilita", abilita: a };
    } else prova = d.prova;
    const luogo = d.luogo === "abilita" ? LUOGO_DI[c.abilita!] : d.luogo === "abitudine" ? abitudine(c.altro!) : d.luogo;
    if (chiuso(s, luogo)) continue;
    const casa = prossimaCasa(s);
    const v = {
      altro: c.altro?.nome,
      abilita: c.abilita && NOME_ABILITA[c.abilita],
      livello: c.abilita && s.io.abilita[c.abilita].livello,
      casa: casa ? ART_CASA[casa.livello] : undefined,
    };
    const passati = s.giorno - (s.usati[`ob-${d.id}`] ?? -99);
    // Dove il racconto è fatto su misura per l'obiettivo, si aspetta che torni nuovo.
    const conRepertorio = prova.tipo === "abilita" || prova.tipo === "lavoro";
    const attesa = passati <= 1 ? 0.15 : passati <= 3 ? 0.5 : 1;
    const talento = c.abilita && s.io.talenti.includes(c.abilita) ? 1.25 : 1;
    possibili.push({
      o: { id: d.id, testo: riempi(d.testo, v), motivo: riempi(d.motivo, v), luogo, prova, altro: c.altro?.id, premio: d.premio },
      peso: d.peso * talento * (conRepertorio ? attesa : passati <= 5 ? 0.02 : 1),
    });
  }
  const scelti: Obiettivo[] = [];
  // Nei giorni speciali il primo obiettivo è quello che si può fare solo oggi.
  const sp = specialeOggi(s)?.obiettivo;
  if (sp) scelti.push({ id: sp.id, testo: sp.testo, motivo: sp.motivo, luogo: sp.luogo as LuogoId, prova: sp.prova as Prova, premio: sp.premio });
  const tipo = (o: Obiettivo) => (o.prova.tipo === "abilita" ? `ab-${o.prova.abilita}` : o.prova.tipo);
  while (scelti.length < 3) {
    const liberi = possibili.filter((p) => !scelti.some((x) => x.testo === p.o.testo || x.id === p.o.id));
    const vari = liberi.filter((p) => !scelti.some((x) => x.luogo === p.o.luogo || tipo(x) === tipo(p.o)));
    scelti.push(scegliPesato(r, vari.length ? vari : liberi, (p) => p.peso).o);
  }
  return scelti;
}
