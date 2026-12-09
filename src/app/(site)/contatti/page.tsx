import type { Metadata } from "next";
import { PhotoPlaceholder } from "@/components/site/blocks";
import { site } from "@/lib/site";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = { title: "Contatti" };

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 border-l-[3px] border-gold pl-5">
      <span className="font-display text-xs font-bold tracking-[0.2em] text-gold-dark uppercase">{label}</span>
      <span className="text-base leading-relaxed">{children}</span>
    </div>
  );
}

export default function ContattiPage() {
  return (
    <>
      <section className="bg-ink text-white">
        <div className="container-site flex flex-col gap-5 py-[72px]">
          <span className="eyebrow text-gold">Contatti</span>
          <h1 className="m-0 max-w-[800px] font-display text-[clamp(32px,4.2vw,52px)] leading-[1.08] font-bold tracking-[-0.015em]">Scrivici o chiamaci.</h1>
          <p className="m-0 max-w-[640px] text-[17px] leading-relaxed text-ink-soft">
            Per un preventivo, una domanda tecnica o un sopralluogo. Rispondiamo il prima possibile.
          </p>
        </div>
      </section>
      <section>
        <div className="container-site flex flex-wrap items-start gap-14 py-[72px]">
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-8">
            <Info label="Sede">{site.address[0]}<br />{site.address[1]}</Info>
            <Info label="Telefono">{site.phone}</Info>
            <Info label="Email"><a href={`mailto:${site.email}`} className="text-ink">{site.email}</a></Info>
            <Info label="Orari">{site.hours}</Info>
            <PhotoPlaceholder label="[Mappa della sede]" className="h-[260px] border border-line" />
          </div>
          <ContactForm />
        </div>
      </section>
    </>
  );
}
