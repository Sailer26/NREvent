/** Riempie i segnaposto {così}. Quelli sconosciuti restano visibili: un errore di testo si nota subito. */
export const riempi = (t: string, v: Record<string, string | number | undefined>): string => {
  const s = t.replace(/\{(\w+)\}/g, (m, k: string) => (v[k] === undefined ? m : String(v[k])));
  return s[0]!.toUpperCase() + s.slice(1);
};
