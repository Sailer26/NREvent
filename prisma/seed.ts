// Dati di esempio presi dai prototipi (docs/design). Idempotente: aggiorna per codice.
// Uso: npx prisma db seed
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const specs = (pairs: [string, string][]) => pairs.map(([etichetta, valore]) => ({ etichetta, valore }));
const defaultSpecs = specs([["Potenza", "[valore]"], ["Copertura", "[valore]"], ["Peso", "[valore]"], ["Dotazione", "[valore]"]]);

// categoria: slug di una categoria creata dalla migrazione (audio, luci, video, strutture, cavi).
type Seed = { codice: string; slug: string; nome: string; categoria: string; descrizione: string; prezzo: number; tot: number; rip?: number; pubblico?: boolean };

const articoli: Seed[] = [
  { codice: "AUD-001", slug: "line-array-compatto", nome: "Line array compatto", categoria: "audio", descrizione: "Sistema di diffusione per sale e piccoli palchi.", prezzo: 180, tot: 8 },
  { codice: "AUD-002", slug: "cassa-attiva", nome: "Cassa attiva", categoria: "audio", descrizione: "Diffusore amplificato per musica dal vivo e parlato.", prezzo: 90, tot: 12, rip: 1 },
  { codice: "AUD-003", slug: "mixer-digitale", nome: "Mixer digitale", categoria: "audio", descrizione: "Regia audio per concerti e convegni.", prezzo: 150, tot: 3 },
  { codice: "AUD-004", slug: "radiomicrofoni", nome: "Radiomicrofoni", categoria: "audio", descrizione: "Palmari e archetti per relatori e artisti.", prezzo: 40, tot: 8 },
  { codice: "LUC-001", slug: "testa-mobile-led", nome: "Testa mobile LED", categoria: "luci", descrizione: "Effetti e illuminazione scenica per spettacoli.", prezzo: 55, tot: 12 },
  { codice: "LUC-002", slug: "proiettore-led", nome: "Proiettore LED", categoria: "luci", descrizione: "Illuminazione d'ambiente e di palco.", prezzo: 30, tot: 24, rip: 2 },
  { codice: "LUC-003", slug: "consolle-luci", nome: "Consolle luci", categoria: "luci", descrizione: "Controllo DMX per impianti luci.", prezzo: 120, tot: 3 },
  { codice: "VID-001", slug: "videoproiettore", nome: "Videoproiettore", categoria: "video", descrizione: "Proiezione per sale, stand e congressi.", prezzo: 300, tot: 4, rip: 1 },
  { codice: "VID-002", slug: "schermo-led-modulare", nome: "Schermo LED modulare", categoria: "video", descrizione: "Sfondi video per palchi e fiere.", prezzo: 500, tot: 20 },
  { codice: "STR-001", slug: "palco-modulare", nome: "Palco modulare", categoria: "strutture", descrizione: "Pedane componibili per eventi interni ed esterni.", prezzo: 600, tot: 30 },
  { codice: "STR-002", slug: "tensostruttura", nome: "Tensostruttura", categoria: "strutture", descrizione: "Copertura per eventi all'aperto.", prezzo: 900, tot: 2 },
  { codice: "STR-003", slug: "tavoli-e-sedute", nome: "Tavoli e sedute", categoria: "strutture", descrizione: "Arredi per ristorazione, conferenze e cerimonie.", prezzo: 700, tot: 4 },
  { codice: "CAV-001", slug: "cavi-xlr", nome: "Cavi XLR", categoria: "cavi", descrizione: "Cavi microfonici bilanciati.", prezzo: 2, tot: 60, pubblico: false },
];

const kits: { nome: string; descrizione: string; prezzo: number; righe: [string, number][] }[] = [
  { nome: "Kit Conferenza", descrizione: "Audio e proiezione per una piccola sala. [Descrizione e uso consigliato]", prezzo: 650, righe: [["AUD-002", 2], ["AUD-003", 1], ["AUD-004", 2], ["VID-001", 1]] },
  { nome: "Kit Serata musicale", descrizione: "Impianto audio e luci per serate e piccoli concerti. [Descrizione e uso consigliato]", prezzo: 780, righe: [["AUD-001", 2], ["LUC-001", 4], ["LUC-003", 1], ["AUD-003", 1]] },
  { nome: "Kit Assemblea", descrizione: "Microfoni, audio e proiezione per assemblee. [Descrizione e uso consigliato]", prezzo: 790, righe: [["AUD-004", 6], ["AUD-003", 1], ["VID-001", 1], ["AUD-002", 2]] },
  { nome: "Kit Palco piccolo", descrizione: "Palco con audio e luci essenziali. [Descrizione e uso consigliato]", prezzo: 1190, righe: [["STR-001", 1], ["LUC-002", 8], ["LUC-003", 1], ["AUD-002", 4]] },
];

async function main() {
  const ids = new Map<string, string>();
  for (const [i, a] of articoli.entries()) {
    const data = {
      slug: a.slug,
      nome: a.nome,
      categoria: { connect: { slug: a.categoria } },
      descrizione: a.descrizione,
      dettaglio: "[Descrizione dell'articolo: uso consigliato, dimensioni dell'evento, punti di forza.]",
      prezzoGiorno: a.prezzo * 100,
      quantitaTotale: a.tot,
      inRiparazione: a.rip ?? 0,
      pubblico: a.pubblico ?? true,
      ordine: i,
    };
    const row = await db.articolo.upsert({
      where: { codice: a.codice },
      create: { codice: a.codice, specifiche: defaultSpecs, ...data },
      update: {},
    });
    ids.set(a.codice, row.id);
  }
  if ((await db.kit.count()) === 0) {
    for (const k of kits) {
      await db.kit.create({
        data: {
          nome: k.nome,
          descrizione: k.descrizione,
          prezzoKit: k.prezzo * 100,
          righe: { create: k.righe.map(([codice, quantita]) => ({ articoloId: ids.get(codice)!, quantita })) },
        },
      });
    }
  }
  console.log(`Seed: ${articoli.length} articoli, ${await db.kit.count()} kit.`);
}

main().finally(() => db.$disconnect());
