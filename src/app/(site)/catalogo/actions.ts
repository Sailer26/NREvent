"use server";

import { z } from "zod";
import { availability } from "@/lib/availability";
import { parseDay } from "@/lib/dates";

export type AvailabilityResult = Record<string, { liberi: number; totale: number }>;

const input = z.object({
  ids: z.array(z.string().max(40)).max(100),
  da: z.string(),
  a: z.string().optional(),
});

/** Disponibilità pubblica di alcuni articoli per un intervallo di date. */
export async function checkAvailability(raw: { ids: string[]; da: string; a?: string }): Promise<AvailabilityResult | null> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return null;
  const da = parseDay(parsed.data.da);
  const a = parseDay(parsed.data.a || parsed.data.da);
  if (!da || !a || a < da) return null;
  const map = await availability(parsed.data.ids, da, a);
  return Object.fromEntries(map);
}
