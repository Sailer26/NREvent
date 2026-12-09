import type { Metadata } from "next";
import { CtaBand, PageHero } from "@/components/site/blocks";
import { ProjectGrid } from "./ProjectGrid";

export const metadata: Metadata = { title: "Progetti" };

export default function ProgettiPage() {
  return (
    <>
      <PageHero eyebrow="Progetti" title="Eventi e installazioni che portano la nostra firma.">
        Una selezione dei lavori più recenti. Filtra per tipo di progetto.
      </PageHero>
      <section>
        <div className="container-site pt-14 pb-24">
          <ProjectGrid />
        </div>
      </section>
      <CtaBand title="Il prossimo progetto potrebbe essere il tuo." href="/preventivo" label="Richiedi un preventivo" />
    </>
  );
}
