import "server-only";

// Notifica a NR (info@nr-event.ch). L'invio email vero arriva in un passo successivo:
// per ora la notifica viene solo scritta nel log del server.
export async function notifyNR(subject: string, body: string) {
  const to = process.env.NOTIFY_EMAIL ?? "info@nr-event.ch";
  console.info(`[notify] a ${to}: ${subject}\n${body}`);
}
