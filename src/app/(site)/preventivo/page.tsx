import type { Metadata } from "next";
import { PageHero } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Richiesta preventivo" };

// Segnaposto: la pagina completa arriva in un passo successivo.
export default function Page() {
  return <PageHero eyebrow="Richiesta preventivo" title="Modulo di richiesta in preparazione.">Nel frattempo usa il modulo contatti con data, luogo ed esigenze dell&apos;evento.</PageHero>;
}
