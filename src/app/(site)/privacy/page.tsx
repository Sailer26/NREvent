import type { Metadata } from "next";
import { PageHero } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Privacy" };

// Segnaposto: la pagina completa arriva in un passo successivo.
export default function Page() {
  return <PageHero eyebrow="Privacy" title="Informativa sulla privacy.">[Testo dell&apos;informativa secondo la nLPD svizzera, da compilare.]</PageHero>;
}
