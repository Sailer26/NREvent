import type { Asse, Azione, Espressione } from "../sim/tipi";

/** Testi delle visite a casa. {altro} = padrone di casa, {nome} = il mio pelosetto. */
export type Porta = "aperta" | "campanello" | "chiusa";
export const NOME_PORTA: Record<Porta, string> = { aperta: "Aperta", campanello: "Campanello", chiusa: "Chiusa" };
export const INFO_PORTA: Record<Porta, string> = {
  aperta: "La sera gli amici entrano da soli, finché c'è posto. Bello, ma un po' stancante.",
  campanello: "Chi passa suona e decidi tu se farlo entrare.",
  chiusa: "Non entra nessuno. Si dorme meglio e si recupera più energia.",
};
export const ALTRUI: Record<Porta, string> = {
  aperta: "La porta è aperta: si può entrare.",
  campanello: "C'è un campanello. Bisogna vedere se ne ha voglia.",
  chiusa: "La porta è chiusa a chiave. Oggi non vuole visite.",
};
export const ACCOGLIE = ["«Entra, entra! Attento al gradino.» Non c'è nessun gradino.", "«Stavo giusto parlando di te. Con la lampada.»", "«Pulisciti le zampe. Tutte.»", "«Sei tu! Allora il biscotto è tuo.»"];
export const RIFIUTA = ["«Sto riordinando i pensieri. Ripassa domani.»", "«Non c'è nessuno», dice la sua voce.", "Si sente correre, poi silenzio. Poi un «Shh».", "«Oggi sono un divano. I divani non aprono.»"];

export interface Attivita {
  id: string;
  testo: string;
  asse: Asse;
  azione: Azione;
  costo: number;
  si: [testo: string, dice: string, faccia: Espressione][];
  no: [testo: string, dice: string, faccia: Espressione][];
}
export const ATTIVITA: Attivita[] = [
  {
    id: "merenda", testo: "Fate merenda insieme", asse: "gentile", azione: "regalare", costo: 3,
    si: [["Merenda da {altro}: quattro biscotti in due, e nessuno conta.", "Tre erano miei.", "felice"], ["{altro} versa il tè. {nome} versa il resto.", "Tovaglia nuova!", "felice"]],
    no: [["Finisce i biscotti di {altro} mentre {altro} cerca i piattini.", "Erano in vista.", "imbarazzato"], ["Inzuppa il biscotto. Poi la zampa. Poi la manica.", "Era un tè profondo.", "imbarazzato"]],
  },
  {
    id: "gioco", testo: "Giocate in salotto", asse: "sereno", azione: "ballare", costo: 0,
    si: [["Nascondino da {altro}: si nasconde così bene che resta a cena.", "Ero la lampada.", "orgoglioso"], ["Costruiscono un fortino con i cuscini di {altro}. Dentro vige il silenzio.", "Parola d'ordine: biscotto.", "felice"]],
    no: [["Gioca a palla in casa di {altro}. Il vaso ha perso.", "Era già triste.", "imbarazzato"], ["Bara a carte e {altro} se ne accorge. Giocavano a memoria.", "Me lo ricordavo diverso.", "imbarazzato"]],
  },
  {
    id: "aiuto", testo: "Aiutalo a riordinare", asse: "diligente", azione: "lavorare", costo: 0,
    si: [["Riordina la libreria di {altro} per colore. Ora è un arcobaleno.", "Il blu era ovunque.", "orgoglioso"], ["Sotto il letto di {altro} trovano un calzino e due ricordi.", "Il calzino era il migliore.", "felice"]],
    no: [["Riordina così bene che {altro} non trova più il letto.", "È sotto «L».", "imbarazzato"], ["Spolvera la casa di {altro} con la coda. La polvere cambia stanza.", "Adesso è in viaggio.", "imbarazzato"]],
  },
];
