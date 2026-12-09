import Link from "next/link";
import type { ReactNode } from "react";

export function PageHero({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <section className="bg-ink text-white">
      <div className="container-site flex flex-col gap-6 py-16 md:py-[88px]">
        <span className="eyebrow text-gold">{eyebrow}</span>
        <h1 className="m-0 max-w-[880px] font-display text-[clamp(34px,4.6vw,56px)] leading-[1.08] font-bold tracking-[-0.015em]">
          {title}
        </h1>
        {children && <p className="m-0 max-w-[680px] text-lg leading-relaxed text-ink-soft">{children}</p>}
      </div>
    </section>
  );
}

export function SectionHead({ eyebrow, title, dark, link }: { eyebrow: string; title: string; dark?: boolean; link?: { href: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="flex max-w-[640px] flex-col gap-4">
        <span className={`eyebrow ${dark ? "text-gold" : "text-gold-dark"}`}>{eyebrow}</span>
        <h2 className="h2">{title}</h2>
      </div>
      {link && (
        <Link href={link.href} className={`link-underline ${dark ? "text-white" : "text-ink"}`}>
          {link.label}
        </Link>
      )}
    </div>
  );
}

export function CtaBand({ title, text, href, label }: { title: string; text?: string; href: string; label: string }) {
  return (
    <section className="bg-gold">
      <div className="container-site flex flex-wrap items-center justify-between gap-8 py-16">
        <div className="flex max-w-[640px] flex-col gap-3">
          <h2 className="m-0 font-display text-[28px] leading-[1.15] font-bold text-ink md:text-[34px]">{title}</h2>
          {text && <p className="m-0 text-[17px] leading-relaxed text-ink">{text}</p>}
        </div>
        <Link href={href} className="btn-dark">{label}</Link>
      </div>
    </section>
  );
}

export function PhotoPlaceholder({ label, className = "", dark }: { label: string; className?: string; dark?: boolean }) {
  return (
    <div className={`flex items-end p-4 ${dark ? "placeholder-dark" : "placeholder-light"} ${className}`}>
      <span className={`text-xs tracking-[0.14em] uppercase ${dark ? "text-ink-muted" : "text-muted"}`}>{label}</span>
    </div>
  );
}
