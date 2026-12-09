import type { Metadata } from "next";
import { PageHero } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Note legali" };

// Segnaposto: la pagina completa arriva in un passo successivo.
export default function Page() {
  return <PageHero eyebrow="Note legali" title="Note legali.">[Ragione sociale, IDI/IVA, sede e responsabile, da compilare.]</PageHero>;
}
