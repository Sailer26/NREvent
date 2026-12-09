"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";

export function CartLink() {
  const { items } = useCart();
  return (
    <Link href="/preventivo" className="btn-gold gap-3" aria-label={`Preventivo, ${items.length} articoli selezionati`}>
      Preventivo
      <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-ink px-2 text-[13px] text-gold">
        {items.length}
      </span>
    </Link>
  );
}
