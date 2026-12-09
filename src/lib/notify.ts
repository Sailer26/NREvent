import "server-only";
import { sendMail } from "@/lib/mail";

/** Notifica a NR (NOTIFY_EMAIL, di default info@nr-event.ch). Non blocca mai il form: gli errori finiscono nel log. */
export async function notifyNR(subject: string, body: string, replyTo?: string) {
  const to = process.env.NOTIFY_EMAIL ?? "info@nr-event.ch";
  await sendMail({ to, subject, text: body, replyTo }).catch((e) => console.error("[notify]", e));
}
