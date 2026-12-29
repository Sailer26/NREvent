import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { ClientsView, type ClientRow } from "./ClientsView";

export const metadata: Metadata = { title: "Clienti" };

export default async function ClientiPage({ searchParams }: PageProps<"/admin/clienti">) {
  await requireUser();
  const sp = await searchParams;
  const clienti = await db.cliente.findMany({
    orderBy: [{ azienda: "asc" }, { nome: "asc" }],
    include: {
      preventivi: { orderBy: { createdAt: "desc" }, select: { id: true, codice: true, tipoEvento: true } },
      fatture: { orderBy: { createdAt: "desc" }, select: { id: true, codice: true } },
    },
  });
  const rows: ClientRow[] = clienti.map((c) => ({
    id: c.id,
    nome: c.nome,
    azienda: c.azienda,
    email: c.email,
    telefono: c.telefono,
    via: c.via,
    cap: c.cap,
    localita: c.localita,
    paese: c.paese,
    note: c.note,
    updatedAt: c.updatedAt.toISOString(),
    preventivi: c.preventivi,
    fatture: c.fatture,
  }));
  return <ClientsView clients={rows} initialId={typeof sp.id === "string" ? sp.id : undefined} />;
}
