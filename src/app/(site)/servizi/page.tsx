import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/blocks";
import { services } from "@/content/services";
import { ServiceList } from "./ServiceList";

export const metadata: Metadata = { title: "Servizi" };

export default function ServiziPage() {
  return (
    <>
      <PageHero eyebrow="Servizi" title="Tutto quello che serve a un evento, in un'unica impresa.">
        Dalla tecnica di palco alle strutture, dal noleggio alla formazione. Scegli un servizio o affidaci l&apos;evento chiavi in mano.
      </PageHero>
      <section>
        <div className="container-site pt-14 pb-6">
          <ServiceList services={services} />
        </div>
      </section>
      <section className="mt-12 bg-ink text-white">
        <div className="container-site flex flex-wrap items-center justify-between gap-8 py-[72px]">
          <div className="flex max-w-[640px] flex-col gap-3">
            <h2 className="m-0 font-display text-[30px] leading-[1.12] font-bold md:text-[34px]">Non sai da dove cominciare?</h2>
            <p className="m-0 text-[17px] leading-relaxed text-ink-soft">Descrivici l&apos;evento: ti proponiamo la configurazione tecnica più adatta.</p>
          </div>
          <Link href="/preventivo" className="btn-gold">Richiedi un preventivo</Link>
        </div>
      </section>
    </>
  );
}
