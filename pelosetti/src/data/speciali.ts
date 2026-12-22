import type { Azione, Espressione, LuogoId } from "../sim/tipi";
import type { ObiettivoDef } from "./obiettivi";

/** Giorni speciali: annunciati la sera prima, cambiano la città, le regole e uno dei tre obiettivi. */
export type Cielo = "neve" | "pioggia" | "coriandoli" | "foglie" | "stelle" | "buio" | "papere" | "festa";
export interface GiornoSpeciale {
  id: string;
  nome: string;
  cielo: Cielo;
  vigilia: string;
  annuncio: string;
  /** Cosa cambia davvero oggi, in parole. */
  regola: string;
  chiusi?: LuogoId[];
  /** Quanto attira di più un posto. */
  pesi?: Partial<Record<LuogoId, number>>;
  /** Punti di amicizia in più a ogni incontro. */
  amicizia?: number;
  /** Prezzi del negozio moltiplicati per questo. */
  sconto?: number;
  /** Turno al supermercato pagato tante volte. */
  paga?: number;
  /** Dove appendere i festoni. */
  festoni?: LuogoId;
  obiettivo: ObiettivoDef;
  eventi: [testo: string, dice: string, azione: Azione, faccia: Espressione, monete?: number][];
}

type Ob = Pick<ObiettivoDef, "testo" | "luogo" | "prova" | "premio" | "riesce" | "fallisce">;
const ob = (id: string, o: Ob): ObiettivoDef => ({ ...o, id: `sp-${id}`, motivo: "Solo oggi: vale più del solito.", peso: 0 });

export const GIORNI_SPECIALI: GiornoSpeciale[] = [
  {
    id: "neve", nome: "Nevica!", cielo: "neve", vigilia: "Domani è prevista neve. Le sciarpe sono già nervose.", annuncio: "La città è tutta bianca. Qualcuno ha già fatto un pupazzo che somiglia a tutti.",
    regola: "Scuola chiusa. In piazza e al campo c'è più gente.", chiusi: ["scuola"], pesi: { piazza: 14, campo: 14 },
    obiettivo: ob("neve", { testo: "Vinci la gara di slittino", luogo: "campo", prova: { tipo: "abilita", abilita: "sport" }, premio: 24, riesce: ["Vince la gara di slittino. Lo slittino era un vassoio.", "Il vassoio è campione."], fallisce: ["Parte con lo slittino. Lo slittino resta lì.", "Sono arrivato, almeno io."] }),
    eventi: [["Fa un pupazzo di neve. Gli presta gli occhiali di qualcuno.", "Ora ci vede benissimo.", "costruire", "felice"], ["Assaggia un fiocco. Poi un altro. Poi ha il singhiozzo freddo.", "Sanno di niente. Buonissimi.", "sorpresa", "felice"], ["Si sdraia per fare un angelo. Viene un'aringa.", "Un'aringa celeste.", "cadere", "imbarazzato"]],
  },
  {
    id: "temporale", nome: "Il grande temporale", cielo: "pioggia", vigilia: "Domani temporale. Le papere sono già in fila.", annuncio: "Piove di lato, di sopra e un po' anche di sotto.",
    regola: "Campo e orto chiusi. Al riparo si fa amicizia più in fretta.", chiusi: ["campo", "orto"], pesi: { ristorante: 12, teatro: 8 }, amicizia: 4,
    obiettivo: ob("temporale", { testo: "Ripara il tetto dell'officina", luogo: "officina", prova: { tipo: "abilita", abilita: "costruzione" }, premio: 24, riesce: ["Ripara il tetto con un ombrello gigante. Tutti sotto.", "C'è posto anche per te."], fallisce: ["Ripara il tetto. Ora piove solo dentro.", "Fuori è asciuttissimo."] }),
    eventi: [["Salta in una pozzanghera. Era più profonda di lui.", "Ho visto un pesce. Salutava.", "cadere", "imbarazzato"], ["Conta i secondi dopo il lampo. Arriva a tre e scappa.", "Tre basta e avanza.", "correre", "spaventato"], ["Balla sotto la pioggia. La pioggia tiene il tempo.", "Plic, plic, e giro!", "ballare", "felice"]],
  },
  {
    id: "mercato", nome: "Il mercato delle occasioni", cielo: "festa", vigilia: "Domani arriva il mercato: prezzi quasi a metà. Conta le monete.", annuncio: "Banchi ovunque. Un signore vende solo coperchi.",
    regola: "Oggi vestiti e mobili costano il 40% in meno. Il turno al supermercato paga il doppio.", sconto: 0.6, paga: 2, pesi: { supermercato: 16 }, festoni: "supermercato",
    obiettivo: ob("mercato", { testo: "Gestisci un banco tutto tuo", luogo: "supermercato", prova: { tipo: "lavoro" }, premio: 26, riesce: ["Vende tutto, anche il banco. Torna a casa con la tovaglia.", "La tovaglia non era in vendita."], fallisce: ["Compra lui la sua merce. Un ottimo cliente.", "Mi sono fatto lo sconto."] }),
    eventi: [["Contratta per dieci minuti. Il prezzo sale.", "Sono un osso duro. Al contrario.", "parlare", "imbarazzato"], ["Trova un cestino pieno di monete spaiate.", "Erano sole. Le ho riunite.", "sorpresa", "felice", 14], ["Prova sette cappelli insieme. Gli dona il quarto.", "Il quarto da sotto.", "ballare", "orgoglioso"]],
  },
  {
    id: "torte", nome: "La gara di torte", cielo: "festa", vigilia: "Domani gara di torte. Stasera qualcuno cucina di nascosto.", annuncio: "Il ristorante profuma fino al mare. I giudici hanno già il tovagliolo.",
    regola: "Tutti al ristorante. Oggi vale la pena cucinare.", pesi: { ristorante: 26 }, festoni: "ristorante",
    obiettivo: ob("torte", { testo: "Partecipa alla gara di torte", luogo: "ristorante", prova: { tipo: "abilita", abilita: "cucina" }, premio: 28, riesce: ["La sua torta vince. Aveva sette piani e un balcone.", "Il balcone era al limone."], fallisce: ["La torta crolla sul giudice. Il giudice chiede il bis.", "Servizio al tavolo."] }),
    eventi: [["Assaggia tutte le torte «per confronto». Due volte.", "Il confronto va confermato.", "dormire", "assonnato"], ["Inciampa e centra una torta. Di faccia.", "Mandorla. Confermo.", "cadere", "imbarazzato"], ["Divide l'ultima fetta con chi passa. Restano le briciole, felici.", "Le briciole sono mie.", "esultare", "felice"]],
  },
  {
    id: "vento", nome: "Vento pazzo", cielo: "foglie", vigilia: "Domani vento forte. Chi ha un cappello lo saluti.", annuncio: "Volano foglie, cappelli e una lettera d'amore senza indirizzo.",
    regola: "Il teatro è chiuso: il sipario è partito. Per terra si trovano monete.", chiusi: ["teatro"], pesi: { piazza: 12, orto: 6 },
    obiettivo: ob("vento", { testo: "Salva i cappelli volanti", luogo: "piazza", prova: { tipo: "asse", asse: "gentile", azione: "correre" }, premio: 22, riesce: ["Riporta undici cappelli. Ognuno, quasi, al suo padrone.", "Quasi conta."], fallisce: ["Insegue un cappello fino al mare. Era un gabbiano.", "Gli stava bene, però."] }),
    eventi: [["Il vento gli porta una moneta. Poi altre. Ringrazia il vento.", "Prego, torni pure.", "sorpresa", "felice", 12], ["Apre la giacca e plana per un metro. Un metro intero.", "Ho visto tutto dall'alto!", "correre", "orgoglioso"], ["Raccoglie una moneta e perde l'equilibrio. In quest'ordine.", "Ne è valsa la pena.", "cadere", "imbarazzato", 8]],
  },
  {
    id: "torneo", nome: "Il torneo della città", cielo: "festa", vigilia: "Domani c'è il torneo. Riposo, acqua e niente scherzi.", annuncio: "Il campo è pieno di bandierine. L'arbitro ha ingoiato il fischietto e fischia respirando.",
    regola: "Tutti al campo. La coppa vale parecchio.", pesi: { campo: 26 }, festoni: "campo",
    obiettivo: ob("torneo", { testo: "Gioca la finale del torneo", luogo: "campo", prova: { tipo: "abilita", abilita: "sport" }, premio: 28, riesce: ["Segna all'ultimo minuto. Con la coda. È valido.", "L'ho allenata apposta."], fallisce: ["Segna tre gol. Nella porta comoda, cioè la sua.", "Era più vicina."] }),
    eventi: [["Fa il tifo così forte che lo ammoniscono.", "Cartellino alla passione.", "esultare", "felice"], ["Guarda la partita al contrario, per vedere se cambia.", "Vincono sempre quelli rossi.", "sorpresa", "felice"], ["Raccoglie la palla e scappa. Pensava fosse il premio.", "Era rotonda e lucida!", "correre", "imbarazzato"]],
  },
  {
    id: "buio", nome: "È saltata la luce", cielo: "buio", vigilia: "Domani lavori alla centrale. Tenete a portata di zampa una candela.", annuncio: "Tutta la città è al buio, di giorno. Nessuno ha ancora capito come.",
    regola: "Supermercato chiuso. Al buio i timidi e gli altri parlano volentieri.", chiusi: ["supermercato"], amicizia: 5,
    obiettivo: ob("buio", { testo: "Riaccendi la città", luogo: "officina", prova: { tipo: "abilita", abilita: "costruzione" }, premio: 28, riesce: ["Collega il filo giusto. La città fa «ooh» tutta insieme.", "Era il filo dietro gli altri."], fallisce: ["Collega un filo. Si accende solo il suo naso.", "Seguite il naso."] }),
    eventi: [["Saluta tutti con gentilezza. Erano quattro lampioni.", "Gente alta, ma di poche parole.", "parlare", "imbarazzato"], ["Racconta storie al buio. Si spaventa da solo, sul finale.", "Lo sapevo e ci sono cascato.", "parlare", "spaventato"], ["Cerca la candela con un'altra candela. Trova la prima.", "Ora ne ho due.", "sorpresa", "orgoglioso"]],
  },
  {
    id: "carnevale", nome: "Carnevale", cielo: "coriandoli", vigilia: "Domani è carnevale. Il costume lo decide il coraggio.", annuncio: "Coriandoli fino alle caviglie. Per chi ha le caviglie.",
    regola: "In piazza c'è tutta la città e gli incontri contano di più.", pesi: { piazza: 26 }, amicizia: 3, festoni: "piazza",
    obiettivo: ob("carnevale", { testo: "Guida la sfilata", luogo: "piazza", prova: { tipo: "asse", asse: "socievole", azione: "ballare" }, premio: 24, riesce: ["Guida la sfilata per tutta la città. Due volte: si era perso.", "Il giro panoramico."], fallisce: ["Guida la sfilata nella fontana. Tutti dietro, in ordine.", "Bravi a seguirmi, però."] }),
    eventi: [["Si traveste da se stesso. Lo riconoscono in pochi.", "Costume riuscitissimo.", "ballare", "orgoglioso"], ["Starnutisce coriandoli per mezz'ora.", "Etcì. Verde. Etcì. Rosa.", "sorpresa", "imbarazzato"], ["Balla con una maschera bellissima. Era un attaccapanni.", "Ottimo ballerino, comunque.", "ballare", "felice"]],
  },
  {
    id: "stelle", nome: "La notte delle stelle", cielo: "stelle", vigilia: "Domani notte cadono le stelle. Preparate un desiderio a testa.", annuncio: "Stasera cadono le stelle. In piazza stendono già le coperte.",
    regola: "Chi si incontra oggi si affeziona molto di più.", amicizia: 7, pesi: { piazza: 16 },
    obiettivo: ob("stelle", { testo: "Organizza la serata delle stelle", luogo: "piazza", prova: { tipo: "asse", asse: "sereno", azione: "esultare" }, premio: 24, riesce: ["Spegne i lampioni e stende le coperte. Tutti a naso in su.", "Shh. Comincia."], fallisce: ["Stende le coperte e ci si addormenta. Tutte sue.", "Le ho viste in sogno."] }),
    eventi: [["Esprime un desiderio. Lo dice a voce alta, a tutti.", "Allora: biscotti.", "sorpresa", "felice"], ["Conta le stelle. A novanta ricomincia, per sicurezza.", "Una mi ha guardato.", "solo", "felice"], ["Saluta una stella cadente. Era un signore con la torcia.", "Il desiderio lo tengo lo stesso.", "salutare", "imbarazzato"]],
  },
  {
    id: "papere", nome: "L'invasione delle papere", cielo: "papere", vigilia: "Domani sono attese delle papere. Non hanno detto quante.", annuncio: "Sono arrivate le papere. Tante. Hanno un piano.",
    regola: "Le papere girano per la città. L'orto è chiuso: lo hanno occupato loro.", chiusi: ["orto"], pesi: { piazza: 14 },
    obiettivo: ob("papere", { testo: "Tratta la pace con le papere", luogo: "piazza", prova: { tipo: "asse", asse: "diligente", azione: "parlare" }, premio: 24, riesce: ["Firma il trattato con le papere. Loro firmano con l'acqua.", "Clausola uno: qua."], fallisce: ["Tratta con le papere. Adesso lavora per loro.", "Pagano in pane."] }),
    eventi: [["Una papera lo segue. Poi due. Poi è una parata.", "Non so dove stiamo andando.", "correre", "felice"], ["Fa «qua» per educazione. Cala il silenzio.", "Cosa ho detto?", "parlare", "spaventato"], ["Perde a braccio di ferro contro una papera. Senza braccia, lei.", "Tecnica superiore.", "cadere", "imbarazzato"]],
  },
];
