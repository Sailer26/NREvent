import "server-only";
import { headers } from "next/headers";

// Protezione base dei form pubblici: campo nascosto (honeypot), tempo minimo di compilazione
// e limite di invii per IP. Il limite è in memoria: basta per un solo container.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MIN_FILL_MS = 3000;
const hits = new Map<string, number[]>();

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Restituisce un motivo di rifiuto, oppure null se l'invio sembra umano. */
export async function checkSpam(formData: FormData, bucket: string): Promise<string | null> {
  if (String(formData.get("website") ?? "") !== "") return "honeypot";
  const started = Number(formData.get("startedAt") ?? 0);
  if (!started || Date.now() - started < MIN_FILL_MS) return "too-fast";

  const key = `${bucket}:${await clientIp()}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return "rate-limit";
  recent.push(now);
  hits.set(key, recent);
  return null;
}
