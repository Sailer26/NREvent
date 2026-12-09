// Testi dei servizi (pagina /servizi e home).
export type Service = {
  id: string;
  title: string;
  short: string;
  text: string;
  tags: string;
  more: string;
  href: string;
  cta: string;
};

export const services: Service[] = [
  { id: "spettacoli", title: "Allestimenti tecnici per spettacoli", short: "Palchi, regia, audio e luci per concerti, spettacoli e serate.", text: "Progettiamo e realizziamo l'impianto tecnico di concerti, spettacoli teatrali e serate: palco, regia audio e luci, video e personale di sala.", tags: "Palco · Audio · Luci · Video · Regia", more: "Dal sopralluogo allo smontaggio: pianta tecnica, scheda di produzione, montaggio, assistenza durante lo spettacolo e rientro del materiale.", href: "/preventivo", cta: "Richiedi un preventivo" },
  { id: "congressi", title: "Tecnica congressuale e traduzione simultanea", short: "Sale, microfoni, proiezione, cabine e impianti per interpreti.", text: "Audio, proiezione e registrazione per convegni, assemblee e conferenze. Impianti per traduzione simultanea con cabine, console interpreti e ricevitori.", tags: "Microfoni · Proiezione · Cabine · Ricevitori", more: "Configurazioni per sale di ogni dimensione, con tecnico in sala per tutta la durata dell'evento e supporto ai relatori.", href: "/preventivo", cta: "Richiedi un preventivo" },
  { id: "noleggio", title: "Noleggio, vendita e montaggio audiovisivo", short: "Impianti professionali con trasporto, montaggio e assistenza.", text: "Apparecchi audiovisivi e multimediali per cinema, stand, teatri, ristoranti e alberghi. Applicazioni audio, luci e video per industrie, abitazioni, locali di divertimento ed eventi.", tags: "Noleggio · Vendita · Montaggio", more: "Scegli dal catalogo singoli articoli o kit già pronti. Trasporto, montaggio e assistenza sono disponibili su richiesta.", href: "/catalogo", cta: "Vai al catalogo" },
  { id: "elettronica", title: "Elettronica ed elettrotecnica", short: "Riparazioni, ingrosso e montaggio di materiale elettronico.", text: "Riparazione di apparecchi elettronici, vendita all'ingrosso di materiale elettronico, vendita e montaggio di altri materiali e apparecchi elettrici.", tags: "Riparazioni · Ingrosso · Montaggio", more: "Un laboratorio per riparazioni e manutenzione, e un servizio di fornitura per installatori e rivenditori.", href: "/contatti", cta: "Contattaci" },
  { id: "strutture", title: "Capannoni, tensostrutture e arredi", short: "Capannoni mobili, prefabbricati, tensostrutture e arredi per eventi.", text: "Acquisto, vendita e noleggio di capannoni mobili e non, e di arredi. Progettazione, fabbricazione e vendita di prefabbricati e tensostrutture.", tags: "Capannoni · Tensostrutture · Prefabbricati · Arredi", more: "Coperture e spazi per eventi all'aperto, fiere e manifestazioni, con progettazione su misura e montaggio.", href: "/preventivo", cta: "Richiedi un preventivo" },
  { id: "formazione", title: "Eventi musicali, formazione e sale multiuso", short: "Corsi per tecnici dello spettacolo e gestione di sale multiuso.", text: "Sosteniamo attività ed eventi musicali, formiamo personale specializzato nella tecnica e nella gestione dello spettacolo e gestiamo sale multiuso.", tags: "Musica · Corsi tecnici · Gestione sale", more: "Percorsi di formazione per tecnici audio, luci e palco, e gestione completa di sale multiuso per eventi e prove.", href: "/contatti", cta: "Chiedi informazioni" },
  { id: "comunicazione", title: "Comunicazione e ufficio stampa", short: "Ufficio stampa e comunicazione degli eventi.", text: "Comunicazione e ufficio stampa per eventi: dal comunicato al materiale promozionale. Importazione ed esportazione di prodotti del settore.", tags: "Stampa · Comunicazione · Import/export", more: "Supporto alla promozione dell'evento prima, durante e dopo, e ricerca di prodotti dal settore internazionale.", href: "/contatti", cta: "Contattaci" },
];

// Le sei schede della home (testi del prototipo Main).
export const homeServices = [
  { title: "Allestimenti per spettacoli", text: "Palchi, regia, audio e luci per concerti, spettacoli e serate." },
  { title: "Tecnica congressuale e traduzione simultanea", text: "Sale, microfoni, proiezione, cabine e impianti per interpreti." },
  { title: "Noleggio audio, luci e video", text: "Impianti professionali con trasporto, montaggio e assistenza." },
  { title: "Installazioni audiovisive", text: "Sistemi fissi per cinema, teatri, stand, hotel, ristoranti e abitazioni." },
  { title: "Strutture, tensostrutture e arredi", text: "Capannoni mobili, prefabbricati, tensostrutture e arredi per eventi." },
  { title: "Formazione e comunicazione", text: "Corsi per tecnici dello spettacolo, ufficio stampa e comunicazione degli eventi." },
];

export const projects = [
  { kind: "Congresso", title: "[Nome evento] — [Località], [Anno]", services: "Audio, proiezione, traduzione simultanea" },
  { kind: "Concerto", title: "[Nome evento] — [Località], [Anno]", services: "Palco, audio, luci" },
  { kind: "Installazione", title: "[Nome progetto] — [Località], [Anno]", services: "Impianto audio-video fisso" },
  { kind: "Struttura", title: "[Nome evento] — [Località], [Anno]", services: "Tensostruttura e arredi" },
  { kind: "Congresso", title: "[Nome evento] — [Località], [Anno]", services: "Regia video, microfoni, registrazione" },
  { kind: "Concerto", title: "[Nome evento] — [Località], [Anno]", services: "Audio, luci, video" },
];

export const projectKinds = ["Tutti", "Congresso", "Concerto", "Installazione", "Struttura"] as const;
