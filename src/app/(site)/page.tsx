import Link from "next/link";
import { CtaBand, PhotoPlaceholder, SectionHead } from "@/components/site/blocks";
import { homeServices, projects } from "@/content/services";

const sectors = ["Congressi", "Teatri e cinema", "Hotel e ristoranti", "Locali e discoteche", "Eventi aziendali", "Fiere e stand"];

const categories = [
  { name: "Audio", key: "Audio", text: "Casse, mixer, microfoni e radiomicrofoni." },
  { name: "Luci", key: "Luci", text: "Teste mobili, proiettori LED e consolle." },
  { name: "Video e proiezione", key: "Video", text: "Proiettori, schermi e regia video." },
  { name: "Strutture e arredi", key: "Strutture", text: "Palchi, tensostrutture, capannoni e arredi." },
];

const reasons = [
  { title: "Un solo referente", text: "Progettazione, noleggio, montaggio e assistenza in loco con un unico interlocutore." },
  { title: "Materiale professionale", text: "Attrezzature per audio, luci e video, con assistenza tecnica e riparazione dell'elettronica." },
  { title: "Competenza sul campo", text: "Tecnici specializzati in spettacolo e congressi. Formiamo anche nuovo personale." },
];

export default function HomePage() {
  return (
    <>
      <section className="bg-ink text-white">
        <div className="container-site flex flex-wrap items-center gap-14 pt-16 pb-16 md:pt-24 md:pb-[88px]">
          <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-7">
            <span className="eyebrow text-gold">NR Event Solutions · Ticino</span>
            <h1 className="m-0 font-display text-[clamp(36px,5vw,64px)] leading-[1.05] font-bold tracking-[-0.015em]">
              Tecnica, noleggio e allestimenti per eventi che funzionano.
            </h1>
            <p className="m-0 max-w-[540px] text-lg leading-relaxed text-ink-soft">
              Audio, luci, video, strutture e personale tecnico. Progettiamo, noleggiamo e montiamo per congressi, spettacoli, hotel e locali in Ticino e in tutta la Svizzera.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/preventivo" className="btn-gold">Richiedi un preventivo</Link>
              <Link href="/catalogo" className="btn-outline-dark">Sfoglia il catalogo</Link>
            </div>
          </div>
          <div className="min-w-0 flex-[1_1_380px]">
            <PhotoPlaceholder dark label="[Foto] Palco con regia audio e luci" className="h-[320px] border-t-[3px] border-gold md:h-[460px]" />
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-white">
        <div className="container-site flex flex-wrap items-center gap-x-10 gap-y-3 py-7">
          <span className="font-display text-xs font-bold tracking-[0.2em] text-gold-dark uppercase">Lavoriamo per</span>
          {sectors.map((s) => (
            <span key={s} className="text-[15px] text-muted">{s}</span>
          ))}
        </div>
      </section>

      <section>
        <div className="container-site flex flex-col gap-12 pt-24 pb-10">
          <SectionHead eyebrow="Cosa facciamo" title="Un unico partner, dalla progettazione al montaggio." link={{ href: "/servizi", label: "Tutti i servizi" }} />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {homeServices.map((s, i) => (
              <div key={s.title} className="flex flex-col gap-3.5 border border-line bg-white p-8">
                <span className="font-display text-[13px] font-bold tracking-[0.2em] text-gold-dark">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="m-0 font-display text-[22px] leading-tight font-bold">{s.title}</h3>
                <p className="m-0 text-[15px] leading-relaxed text-muted">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-14 bg-ink text-white">
        <div className="container-site flex flex-col gap-12 py-24">
          <SectionHead dark eyebrow="Catalogo noleggio" title="Scegli l'attrezzatura, noi pensiamo al resto." link={{ href: "/catalogo", label: "Apri il catalogo" }} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => (
              <Link key={c.key} href={`/catalogo?categoria=${c.key}`} className="flex flex-col gap-3 border border-panel-line bg-panel p-8 text-white no-underline hover:border-gold">
                <span className="font-display text-2xl font-bold">{c.name}</span>
                <span className="text-sm leading-relaxed text-ink-muted">{c.text}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="container-site flex flex-wrap gap-14 py-24">
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
            <span className="eyebrow text-gold-dark">Perché NR</span>
            <h2 className="h2">Precisione tecnica, senza complicazioni.</h2>
          </div>
          <div className="flex min-w-0 flex-[2_1_480px] flex-col gap-8">
            {reasons.map((r) => (
              <div key={r.title} className="flex flex-col gap-2 border-l-[3px] border-gold pl-6">
                <h3 className="m-0 font-display text-xl font-bold">{r.title}</h3>
                <p className="m-0 text-[15px] leading-relaxed text-muted">{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="container-site flex flex-col gap-12 py-24">
          <SectionHead eyebrow="Progetti recenti" title="Eventi che abbiamo seguito." link={{ href: "/progetti", label: "Tutti i progetti" }} />
          <div className="grid gap-6 md:grid-cols-3">
            {projects.slice(0, 3).map((p, i) => (
              <Link key={i} href="/progetti" className="flex flex-col gap-4 text-ink no-underline">
                <PhotoPlaceholder label="[Foto evento]" className="h-60" />
                <span className="text-xs font-semibold tracking-[0.2em] text-gold-dark uppercase">{p.kind}</span>
                <span className="font-display text-xl font-bold">{p.title}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CtaBand title="Hai un evento in programma?" text="Raccontaci data, luogo ed esigenze. Ti rispondiamo con un preventivo su misura." href="/preventivo" label="Richiedi un preventivo" />
    </>
  );
}
