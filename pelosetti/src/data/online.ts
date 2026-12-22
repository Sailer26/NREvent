import type { EsitoPorta, Gesto } from "../rete/protocollo";

export const NOME_GESTO: Record<Gesto, string> = { ciao: "Saluta", risata: "Ridi", cuore: "Abbraccia", ballo: "Balla", vieni: "Invita", scusa: "Chiedi scusa" };
export const DICE_GESTO: Record<Gesto, string> = { ciao: "Ciao!", risata: "Ahahah!", cuore: "Ti voglio bene!", ballo: "Balliamo!", vieni: "Vieni da me?", scusa: "Scusa. Era il gomito." };

export const O = {
  titolo: "Città online",
  spiega: "Incontra i pelosetti degli altri mentre camminano davvero in città, e suona alle loro porte.",
  vedono: "Gli altri vedono il tuo pelosetto (nome, aspetto, carattere), la sua casa e dove cammina. Niente email e niente chat: solo gesti già pronti.",
  nome: "Il nome «{nome}» sarà visibile a tutti: se è il tuo vero nome, prima ricomincia con un altro.",
  invito: "Codice della città", entra: "Entra in città", sto: "Entro…",
  errori: {
    invito: "Questo codice non apre la città. Controllalo con chi te l'ha dato.",
    troppi: "Troppi tentativi. Riprova tra un'ora.",
    rete: "Il server non risponde. Riprova tra poco: il gioco continua lo stesso.",
    altro: "Non è andata. Ricarica la pagina e riprova.",
  },
  stato: { collego: "Mi collego…", dentro: "Sei in città", perso: "Linea caduta: riprovo da solo.", altrove: "La città è aperta in un'altra finestra.", fuori: "Questo ingresso non vale più.", pieno: "La città è piena. Riprova tra poco." },
  riprova: "Torna qui",
  adesso: "In città adesso ({n})", nessuno: "Per ora ci sei solo tu. Passa il codice a qualcuno.",
  prima: "Passati di recente", inGiro: "in giro", aCasa: "a casa", assente: "non c'è",
  suona: "Suona da {nome}", entraDa: "Entra da {nome}", biglietto: "Lascia un biglietto a {nome}", suono: "Suono da {nome}…", smetti: "Lascia stare",
  porta: { aperta: "Porta aperta", campanello: "Campanello", chiusa: "Porta chiusa" },
  esiti: {
    entra: "", no: "{nome} non apre: adesso non può.", chiusa: "La porta di {nome} è chiusa.", piena: "Da {nome} non c'è più posto.",
    assente: "{nome} non c'è. Hai lasciato un biglietto sotto la porta.", scaduto: "{nome} non ha risposto.", aspetta: "Hai appena suonato. Riprova tra un paio di minuti.", impossibile: "Lì non si può suonare.",
  } satisfies Record<EsitoPorta, string>,
  suonano: "{nome} suona alla porta", apri: "Fallo entrare", noGrazie: "Adesso no",
  stanza: "Casa di {nome}", stanzaMia: "Ospiti a casa tua", posti: "Dentro: {n} su {max}. Tocca una casella per camminare.",
  esci: "Saluta ed esci", torna: "Torna in città", raggiungi: "Vai dai tuoi ospiti ({n})", chiusa: "La visita è finita.",
  gesti: "Gesti", biglietti: "Sono passati da te", entrato: "{nome} è venuto a trovarti", trovato: "{nome} ha suonato, ma non c'eri", letti: "Ho visto",
  blocca: "Blocca {nome}", bloccaSicuro: "Non vi vedrete più, in nessuno dei due sensi. Non si può annullare da qui.", bloccaSi: "Sì, blocca",
  lascia: "Esci dalla città online", lasciaInfo: "Cancella dal server il tuo pelosetto, la casa e le visite. La partita qui resta com'è.", lasciaSi: "Esci e cancella", lasciato: "Cancellato dal server.", sospeso: "Questo ingresso è stato sospeso. Chiedi a chi gestisce la città.",
  privacy: "La partita resta in questo browser. Nella città online il server tiene solo ciò che gli altri vedono e le ultime visite; se non torni per 180 giorni cancella tutto da solo.",
  haCasa: "Abita qui: {casa}. Alla porta: {porta}.",
  giornoN: "Giorno {n}",
};
