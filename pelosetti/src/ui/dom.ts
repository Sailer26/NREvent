type Figlio = Node | string | null | undefined | false | Figlio[];
type Attributi = Record<string, unknown>;

/** Crea un elemento. I testi passano sempre come testo semplice, mai come HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attr: Attributi | null = null, ...figli: Figlio[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attr ?? {})) {
    // aria-pressed="false" ha un significato: gli attributi aria restano sempre scritti.
    if (k.startsWith("aria-") && typeof v === "boolean") {
      el.setAttribute(k, String(v));
      continue;
    }
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === "class") el.className = String(v);
    else if (k === "value") (el as HTMLInputElement).value = String(v);
    else if (k === "style") el.style.cssText = String(v);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  aggiungi(el, figli);
  return el;
}
function aggiungi(el: Element, figli: Figlio[]) {
  for (const f of figli) {
    if (Array.isArray(f)) aggiungi(el, f);
    else if (f !== null && f !== undefined && f !== false) el.append(f);
  }
}
export const svuota = (el: Element, ...figli: Figlio[]) => {
  el.replaceChildren();
  aggiungi(el, figli);
};

const I = (d: string, pieno = false) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${pieno ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
/** Icone disegnate a mano per il gioco. */
const ICONE = {
  citta: I('<path d="M3 21V11l5-4 5 4v10"/><path d="M13 21V5l4-2 4 3v15"/><path d="M2 21h20M7 21v-4h2v4M17 9v.5M17 13v.5M17 17v.5"/>'),
  pelosetto: I('<path d="M5 8 4 3l5 2.6a9 9 0 0 1 6 0L20 3l-1 5c1.300 1.800 2 3.600 2 5.500C21 18.500 17 21 12 21s-9-2.500-9-7.500C3 11.600 3.700 9.800 5 8Z"/><path d="M8.800 12v1M15.200 12v1M10 16.500c1.200 1 2.800 1 4 0"/>'),
  amici: I('<path d="M12 20S4 15.200 4 9.600C4 6.800 6 5 8.200 5c1.600 0 3 .9 3.800 2.400C12.800 5.900 14.200 5 15.800 5 18 5 20 6.800 20 9.600 20 15.200 12 20 12 20Z"/>'),
  casa: I('<path d="M3 11.500 12 4l9 7.500"/><path d="M5.500 10v10h13V10"/><path d="M10 20v-5.500h4V20"/>'),
  video: I('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9.200 5 2.800-5 2.800Z" fill="currentColor"/>'),
  ingranaggio: I('<circle cx="12" cy="12" r="3.200"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800"/>'),
  pausa: I('<path d="M8.500 5v14M15.500 5v14"/>'),
  play: I('<path d="m8 5 11 7-11 7Z"/>', true),
  veloce: I('<path d="m4 6 8 6-8 6ZM13 6l8 6-8 6Z"/>', true),
  luna: I('<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z"/>'),
  mirino: I('<circle cx="12" cy="12" r="6"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>'),
  piu: I('<path d="M12 5v14M5 12h14"/>'),
  meno: I('<path d="M5 12h14"/>'),
  x: I('<path d="m6 6 12 12M18 6 6 18"/>'),
  moneta: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f5b82e" stroke="#9a5f10" stroke-width="2"/><path d="M8.500 14.500c-1.400-3 .500-6 3.500-6s4.900 3 3.500 6-5.600 3-7 0Z" fill="#fbe08a" stroke="#9a5f10" stroke-width="1.500"/></svg>',
  freccia: I('<path d="m9 5 7 7-7 7"/>'),
  direzione: I('<path d="M4 12h15M12.500 5.500 19 12l-6.500 6.500"/>'),
  indietro: I('<path d="m15 5-7 7 7 7"/>'),
  condividi: I('<path d="M12 15V3.500M7.500 7.500 12 3l4.500 4.500"/><path d="M5 12v7.500h14V12"/>'),
  scarica: I('<path d="M12 4v11M7.500 11 12 15.500 16.500 11"/><path d="M5 19.500h14"/>'),
  segnalibro: I('<path d="M6.500 4h11v16.500L12 16.500l-5.500 4Z"/>'),
  copia: I('<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.500"/><path d="M15.500 8.500V6A2.500 2.500 0 0 0 13 3.500H6A2.500 2.500 0 0 0 3.500 6v7A2.500 2.500 0 0 0 6 15.500h2.500"/>'),
  dado: I('<path d="M4.500 9.500A8 8 0 0 1 19 8M19.500 14.500A8 8 0 0 1 5 16"/><path d="M19.500 3.500V8H15M4.500 20.500V16H9"/>'),
  stella: I('<path d="m12 3.500 2.600 5.400 5.900.800-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.800Z"/>', true),
} as const;
export type Icona = keyof typeof ICONE;
export function icona(n: Icona): HTMLSpanElement {
  const s = h("span", { class: "ico" });
  s.innerHTML = ICONE[n];
  return s;
}

export function bottone(testo: string, onclick: () => void, o: { tipo?: string; icona?: Icona; spento?: boolean; id?: string } = {}): HTMLButtonElement {
  return h("button", { type: "button", class: `btn ${o.tipo ?? ""}`, onclick, disabled: o.spento, "data-id": o.id }, o.icona && icona(o.icona), h("span", null, testo));
}
export function bottoneIcona(nome: string, i: Icona, onclick: () => void, extra = "", id?: string): HTMLButtonElement {
  return h("button", { type: "button", class: `btn-ico ${extra}`, onclick, "aria-label": nome, title: nome, "data-id": id }, icona(i));
}

export const segno = (n: number) => (n > 0 ? `+${numero(n)}` : n < 0 ? `−${numero(-n)}` : "0");
export const numero = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ","));
export const riduciMoto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
