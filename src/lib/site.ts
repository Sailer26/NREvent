// Dati di contatto mostrati sul sito. I valori tra [parentesi] sono segnaposto da compilare.
export const site = {
  name: "NR Event Solutions",
  email: "info@nr-event.ch",
  phone: "[+41 00 000 00 00]",
  address: ["[Indirizzo]", "[CAP] [Località], Svizzera"],
  hours: "[Lun–Ven, 00:00–00:00]",
};

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/chi-siamo", label: "Chi siamo" },
  { href: "/servizi", label: "Servizi" },
  { href: "/catalogo", label: "Catalogo" },
  { href: "/progetti", label: "Progetti" },
  { href: "/contatti", label: "Contatti" },
] as const;
