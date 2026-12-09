"use client";

import { useState } from "react";
import { Chip, PageHeader, ToastProvider, useRun } from "@/components/admin/ui";
import { changeOwnPassword, createUser, resetPassword, setUserActive } from "./actions";

type User = { id: string; nome: string; email: string; attivo: boolean; ultimoAccesso: string };

export function UsersView(props: { users: User[]; meId: string }) {
  return (
    <ToastProvider>
      <Users {...props} />
    </ToastProvider>
  );
}

function Users({ users, meId }: { users: User[]; meId: string }) {
  const { run, pending } = useRun();
  const [nu, setNu] = useState({ nome: "", email: "" });
  const [shown, setShown] = useState<{ who: string; password: string } | null>(null);
  const [pw, setPw] = useState({ current: "", next: "" });

  return (
    <>
      <PageHeader title="Utenti" subtitle="Chi può accedere al pannello" />

      {shown && (
        <div role="status" className="panel flex flex-col gap-2 border-l-[3px] border-l-gold p-5 text-sm">
          <strong>Password provvisoria per {shown.who}</strong>
          <code className="w-fit bg-paper px-3 py-2 font-mono text-base select-all">{shown.password}</code>
          <span className="text-muted">Comunicala di persona: non verrà più mostrata. L&apos;utente può cambiarla da questa pagina dopo l&apos;accesso.</span>
          <button type="button" className="btn-a-light self-start" onClick={() => setShown(null)}>Ho preso nota</button>
        </div>
      )}

      <div className="flex flex-wrap items-start gap-6">
        <section className="panel flex min-w-0 flex-[3_1_460px] flex-col overflow-x-auto" aria-label="Elenco utenti">
          {users.map((u) => (
            <div key={u.id} className="flex min-w-[460px] flex-wrap items-center gap-3 border-b border-[#EFEBDD] px-5 py-4 text-sm">
              <span className="flex min-w-0 flex-[2] flex-col">
                <span className="font-semibold">{u.nome}{u.id === meId && <span className="font-normal text-muted"> (tu)</span>}</span>
                <span className="truncate text-muted">{u.email}</span>
              </span>
              <span className="flex-[1.2] text-xs text-muted">
                {u.ultimoAccesso ? `Ultimo accesso ${new Date(u.ultimoAccesso).toLocaleDateString("it-CH")}` : "Mai entrato"}
              </span>
              <Chip tone={u.attivo ? "green" : "grey"}>{u.attivo ? "Attivo" : "Disattivato"}</Chip>
              {u.id !== meId && (
                <span className="flex gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    className="btn-a-light min-h-10 px-3"
                    onClick={() => window.confirm(`Generare una nuova password per ${u.nome}? Quella attuale smetterà di funzionare.`) && run(() => resetPassword(u.id), (r) => r.data && setShown({ who: u.nome, password: r.data.password }))}
                  >
                    Nuova password
                  </button>
                  <button type="button" disabled={pending} className="btn-a-light min-h-10 px-3" onClick={() => run(() => setUserActive(u.id, !u.attivo))}>
                    {u.attivo ? "Disattiva" : "Riattiva"}
                  </button>
                </span>
              )}
            </div>
          ))}
        </section>

        <div className="flex min-w-0 flex-[2_1_320px] flex-col gap-6">
          <form
            className="panel flex flex-col gap-3 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => createUser(nu), (r) => { if (r.data) { setShown({ who: nu.nome, password: r.data.password }); setNu({ nome: "", email: "" }); } });
            }}
          >
            <h2 className="m-0 font-display text-lg font-bold">Aggiungi utente</h2>
            <div className="flex flex-col gap-1">
              <label htmlFor="nu-nome" className="label">Nome</label>
              <input id="nu-nome" required value={nu.nome} onChange={(e) => setNu({ ...nu, nome: e.target.value })} className="field h-11 text-sm" />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="nu-email" className="label">Email</label>
              <input id="nu-email" type="email" required value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} className="field h-11 text-sm" />
            </div>
            <button type="submit" disabled={pending} className="btn-a-gold self-start">Crea utente</button>
          </form>

          <form
            className="panel flex flex-col gap-3 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => changeOwnPassword(pw.current, pw.next), () => setPw({ current: "", next: "" }));
            }}
          >
            <h2 className="m-0 font-display text-lg font-bold">Cambia la tua password</h2>
            <div className="flex flex-col gap-1">
              <label htmlFor="pw-cur" className="label">Password attuale</label>
              <input id="pw-cur" type="password" autoComplete="current-password" required value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className="field h-11 text-sm" />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="pw-new" className="label">Nuova password (almeno 10 caratteri)</label>
              <input id="pw-new" type="password" autoComplete="new-password" minLength={10} required value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className="field h-11 text-sm" />
            </div>
            <button type="submit" disabled={pending} className="btn-a-dark self-start">Cambia password</button>
          </form>
        </div>
      </div>
    </>
  );
}
