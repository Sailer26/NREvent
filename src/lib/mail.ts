import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { site } from "@/lib/site";

export type MailResult = { sent: true } | { sent: false; reason: "non-configurato" | "errore"; error?: string };

type Mail = {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
  attachments?: { filename: string; content: Buffer }[];
};

let transport: Transporter | null | undefined;

function getTransport(): Transporter | null {
  if (transport !== undefined) return transport;
  const host = process.env.SMTP_HOST;
  if (!host) return (transport = null);
  const port = Number(process.env.SMTP_PORT ?? 587);
  transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // 465 = TLS diretto, 587 = STARTTLS
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" } : undefined,
  });
  return transport;
}

export const mailConfigured = () => Boolean(process.env.SMTP_HOST);

const from = () => process.env.SMTP_FROM ?? `${site.name} <${site.email}>`;

const html = (text: string) =>
  `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#0E0E0E;max-width:600px">${text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .split("\n\n")
    .map((p) => `<p style="margin:0 0 14px">${p.replace(/\n/g, "<br>")}</p>`)
    .join("")}</div>`;

/** Invia un'email. Senza SMTP configurato la scrive solo nel log (sviluppo) e restituisce `non-configurato`. */
export async function sendMail(m: Mail): Promise<MailResult> {
  const t = getTransport();
  if (!t) {
    console.info(`[mail non configurata] a ${m.to}: ${m.subject}\n${m.text}${m.attachments?.length ? `\n(allegati: ${m.attachments.map((a) => a.filename).join(", ")})` : ""}`);
    return { sent: false, reason: "non-configurato" };
  }
  try {
    await t.sendMail({ from: from(), to: m.to, replyTo: m.replyTo, subject: m.subject, text: m.text, html: html(m.text), attachments: m.attachments });
    return { sent: true };
  } catch (e) {
    console.error(`[mail] invio a ${m.to} non riuscito:`, e);
    return { sent: false, reason: "errore", error: e instanceof Error ? e.message : String(e) };
  }
}

/** Firma in fondo alle email ai clienti. */
export const firma = (d: { ragioneSociale: string; titolare: string; email: string; telefono: string }) =>
  ["Cordiali saluti", [d.titolare, d.ragioneSociale].filter(Boolean).join(" — "), [d.email, d.telefono].filter(Boolean).join(" · ")].filter(Boolean).join("\n");
