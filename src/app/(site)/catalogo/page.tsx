import type { Metadata } from "next";
import { PageHero } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Catalogo" };

// Segnaposto: la pagina completa arriva in un passo successivo.
export default function Page() {
  return <PageHero eyebrow="Catalogo" title="Catalogo noleggio in preparazione.">Nel frattempo scrivici: ti mandiamo la disponibilità aggiornata.</PageHero>;
}
