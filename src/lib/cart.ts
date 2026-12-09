"use client";

import { useSyncExternalStore } from "react";

// Carrello del preventivo, salvato nel browser (localStorage "nr_cart").
export type CartItem = { id: string; nome: string; categoria: string; qty: number };
export type Cart = { items: CartItem[]; da?: string; a?: string };

const KEY = "nr_cart";
const EMPTY: Cart = { items: [] };
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Cart } = { raw: null, value: EMPTY };

function read(): Cart {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cache.raw) return cache.value;
  let value = EMPTY;
  try {
    const parsed = JSON.parse(raw ?? "null");
    if (parsed && Array.isArray(parsed.items)) {
      value = {
        items: parsed.items
          .filter((i: CartItem) => i && typeof i.id === "string" && typeof i.nome === "string")
          .map((i: CartItem) => ({ ...i, qty: Math.max(1, Math.min(999, Math.floor(Number(i.qty) || 1))) })),
        da: typeof parsed.da === "string" ? parsed.da : undefined,
        a: typeof parsed.a === "string" ? parsed.a : undefined,
      };
    }
  } catch {
    // contenuto non valido: carrello vuoto
  }
  cache = { raw, value };
  return value;
}

function write(cart: Cart) {
  try {
    if (cart.items.length === 0 && !cart.da && !cart.a) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(cart));
  } catch {
    // storage non disponibile (es. navigazione privata restrittiva)
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart(): Cart {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export const cart = {
  get: read,
  has: (id: string) => read().items.some((i) => i.id === id),
  add(item: Omit<CartItem, "qty">, qty = 1) {
    const c = read();
    const found = c.items.find((i) => i.id === item.id);
    const items = found
      ? c.items.map((i) => (i.id === item.id ? { ...i, qty: i.qty + qty } : i))
      : [...c.items, { ...item, qty }];
    write({ ...c, items });
  },
  setQty(id: string, qty: number) {
    const c = read();
    write({ ...c, items: c.items.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(999, qty)) } : i)) });
  },
  remove(id: string) {
    const c = read();
    write({ ...c, items: c.items.filter((i) => i.id !== id) });
  },
  setDates(da?: string, a?: string) {
    write({ ...read(), da: da || undefined, a: a || undefined });
  },
  clear() {
    write(EMPTY);
  },
};
