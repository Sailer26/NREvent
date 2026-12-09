"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { navLinks } from "@/lib/site";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

// La voce attiva dipende dall'URL: letta dentro Suspense, così la pagina resta prerenderizzabile.
function ActiveLinks({ onNavigate }: { onNavigate: () => void }) {
  return <Links pathname={usePathname()} onNavigate={onNavigate} />;
}

function Links({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return (
    <>
          {navLinks.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center border-b-2 text-sm font-medium no-underline ${
                  active ? "border-gold text-ink" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
    </>
  );
}

export function SiteNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="relative border-b border-line bg-white">
      <div className="container-site flex items-center justify-between gap-8 py-2.5">
        <Link href="/" className="flex items-center" aria-label="NR Event Solutions, home">
          <Image src="/logo.png" alt="NR Event Solutions" width={1271} height={382} priority className="h-[52px] w-auto" />
        </Link>

        <button
          type="button"
          className="btn-sm lg:hidden"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Chiudi" : "Menu"}
        </button>

        <nav
          id="site-menu"
          aria-label="Principale"
          className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-[73px] z-20 flex-col gap-0 border-b border-line bg-white px-6 pb-6 lg:static lg:flex lg:flex-row lg:items-center lg:gap-7 lg:border-0 lg:p-0`}
        >
          <Suspense fallback={<Links pathname="" onNavigate={() => setOpen(false)} />}>
            <ActiveLinks onNavigate={() => setOpen(false)} />
          </Suspense>
          <Link
            href="/admin"
            className="mt-3 flex min-h-11 items-center rounded-[2px] border border-line-strong px-3.5 text-[13px] font-semibold text-muted no-underline lg:mt-0"
          >
            Area admin
          </Link>
          <Link
            href="/preventivo"
            onClick={() => setOpen(false)}
            className="mt-3 flex min-h-11 items-center justify-center rounded-[2px] bg-gold px-5 font-display text-[13px] font-bold tracking-[0.08em] text-ink uppercase no-underline lg:mt-0"
          >
            Richiedi preventivo
          </Link>
        </nav>
      </div>
    </header>
  );
}
