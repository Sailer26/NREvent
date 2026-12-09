"use server";

import { refresh } from "next/cache";
import { ok, type ActionResult } from "@/lib/admin/result";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export async function toggleTodo(chiave: string, fatto: boolean): Promise<ActionResult> {
  await requireUser();
  const key = chiave.slice(0, 200);
  if (fatto) await db.promemoriaFatto.upsert({ where: { chiave: key }, create: { chiave: key }, update: {} });
  else await db.promemoriaFatto.deleteMany({ where: { chiave: key } });
  refresh();
  return ok("");
}
