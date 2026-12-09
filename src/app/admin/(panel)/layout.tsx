import { Suspense } from "react";
import { AdminSide } from "@/components/admin/AdminSide";
import { requireUser } from "@/lib/auth/session";
import { logout } from "../login/actions";

async function UserBox() {
  const u = await requireUser();
  return (
    <div className="flex flex-col gap-1 px-3">
      <span className="text-xs text-[#8C8C86]">{u.nome}</span>
      <form action={logout}>
        <button type="submit" className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-sm text-ink-muted hover:text-white">Esci</button>
      </form>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-paper lg:flex-row">
      <AdminSide footer={<Suspense fallback={null}><UserBox /></Suspense>} />
      <main className="flex min-w-0 flex-1 flex-col gap-7 px-4 pt-8 pb-16 md:px-10 md:pt-9">
        <Suspense fallback={<p className="text-sm text-muted">Caricamento…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}
