import type { Metadata } from "next";
import { CtaBand, PageHero, PhotoPlaceholder } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Chi siamo" };

const principles = [
  { title: "Affidabilità", text: "Puntualità in montaggio, attrezzature pronte e un tecnico presente quando serve." },
  { title: "Chiarezza", text: "Preventivi leggibili, con ogni voce spiegata: cosa serve, cosa costa, cosa è incluso." },
  { title: "Competenza", text: "Personale specializzato in tecnica dello spettacolo e congressuale, in continua formazione." },
];

const team = Array.from({ length: 4 }, () => ({ name: "[Nome Cognome]", role: "[Ruolo]" }));

export default function ChiSiamoPage() {
  return (
    <>
      <PageHero eyebrow="Chi siamo" title="Dietro ogni evento riuscito c'è una tecnica che non si nota.">
        NR Event Solutions è un&apos;impresa generale per eventi: organizzazione, gestione, tecnica e noleggio. Lavoriamo in Ticino e in tutta la Svizzera.
      </PageHero>

      <section>
        <div className="container-site flex flex-wrap items-center gap-16 py-24">
          <PhotoPlaceholder label="[Foto] Il team al lavoro" className="h-[320px] min-w-0 flex-[1_1_420px] border-t-[3px] border-gold md:h-[440px]" />
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5">
            <span className="eyebrow text-gold-dark">La nostra storia</span>
            <h2 className="m-0 font-display text-[30px] leading-[1.12] font-bold tracking-[-0.01em] md:text-4xl">Dalla tecnica di palco a un servizio completo.</h2>
            <p className="m-0 text-base leading-[1.7] text-muted">[Racconta qui come è nata NR Event Solutions, chi sono i fondatori e da quanto tempo lavorate nel settore.]</p>
            <p className="m-0 text-base leading-[1.7] text-muted">Il nostro lavoro copre tutto ciò che serve a un evento: attrezzature, strutture, personale e comunicazione. Così chi organizza ha un solo referente.</p>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="container-site flex flex-col gap-12 py-24">
          <div className="flex max-w-[640px] flex-col gap-4">
            <span className="eyebrow text-gold-dark">Come lavoriamo</span>
            <h2 className="h2">Tre principi, applicati a ogni incarico.</h2>
          </div>
          <div className="grid gap-10 md:grid-cols-3">
            {principles.map((p) => (
              <div key={p.title} className="flex flex-col gap-2.5 border-l-[3px] border-gold pl-6">
                <h3 className="m-0 font-display text-[22px] font-bold">{p.title}</h3>
                <p className="m-0 text-[15px] leading-[1.65] text-muted">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="container-site flex flex-col gap-12 py-24">
          <div className="flex flex-col gap-4">
            <span className="eyebrow text-gold-dark">Il team</span>
            <h2 className="h2">Le persone di NR.</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((m, i) => (
              <div key={i} className="flex flex-col gap-3.5">
                <PhotoPlaceholder label="[Foto]" className="h-[280px]" />
                <span className="font-display text-lg font-bold">{m.name}</span>
                <span className="text-sm text-muted">{m.role}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBand title="Parliamo del tuo prossimo evento." href="/contatti" label="Contattaci" />
    </>
  );
}
