"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";

const links = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/preventivi", label: "Preventivi" },
  { href: "/admin/fatture", label: "Fatture" },
  { href: "/admin/clienti", label: "Clienti" },
  { href: "/admin/magazzino", label: "Magazzino" },
  { href: "/admin/kit", label: "Kit di noleggio" },
  { href: "/admin/utenti", label: "Utenti" },
  { href: "/admin/impostazioni", label: "Impostazioni" },
];

function Links({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return links.map((l) => {
    const on = pathname.startsWith(l.href);
    return (
      <Link
        key={l.href}
        href={l.href}
        onClick={onNavigate}
        aria-current={on ? "page" : undefined}
        className={`flex min-h-11 items-center border-l-[3px] px-3 text-[15px] font-medium no-underline ${on ? "border-gold bg-[#1C1C1F] text-white" : "border-transparent text-ink-muted hover:text-white"}`}
      >
        {l.label}
      </Link>
    );
  });
}

function ActiveLinks({ onNavigate }: { onNavigate: () => void }) {
  return <Links pathname={usePathname()} onNavigate={onNavigate} />;
}

export function AdminSide({ footer }: { footer: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <aside className="flex flex-col gap-8 bg-ink px-4 py-5 text-ink-muted lg:sticky lg:top-0 lg:h-screen lg:w-[260px] lg:flex-none lg:py-7">
      <div className="flex items-center justify-between gap-4">
        <Link href="/admin/dashboard" className="flex flex-col gap-1.5 px-2 no-underline">
          <Image src="/logo-on-dark.png" alt="NR Event Solutions" width={1271} height={382} className="h-10 w-auto" />
          <span className="text-[9px] tracking-[0.45em] text-gold">GESTIONALE</span>
        </Link>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="admin-nav" className="min-h-11 cursor-pointer rounded-[2px] border border-panel-line bg-transparent px-4 text-sm font-semibold text-white lg:hidden">
          {open ? "Chiudi" : "Menu"}
        </button>
      </div>
      <nav id="admin-nav" aria-label="Gestione" className={`${open ? "flex" : "hidden"} flex-col gap-1 lg:flex`}>
        <span className="px-3 pb-2 text-[11px] tracking-[0.2em] text-[#8C8C86] uppercase">Gestione</span>
        <Suspense fallback={<Links pathname="" onNavigate={close} />}>
          <ActiveLinks onNavigate={close} />
        </Suspense>
      </nav>
      <div className={`${open ? "flex" : "hidden"} mt-auto flex-col gap-1 border-t border-panel-line pt-6 lg:flex`}>
        <Link href="/" className="flex min-h-11 items-center px-3 text-sm text-ink-muted no-underline hover:text-white">Vai al sito</Link>
        {footer}
      </div>
    </aside>
  );
}
