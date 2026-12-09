import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Accesso" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-ink p-6">
      <div className="flex w-full max-w-[400px] flex-col gap-8 border-t-[3px] border-gold bg-white p-8">
        <Image src="/logo.png" alt="NR Event Solutions" width={1271} height={382} priority className="h-12 w-auto self-start" />
        <div className="flex flex-col gap-1">
          <h1 className="m-0 font-display text-2xl font-bold">Gestionale</h1>
          <p className="m-0 text-sm text-muted">Accedi per gestire preventivi, fatture e magazzino.</p>
        </div>
        <LoginForm />
        <Link href="/" className="text-sm text-muted">← Torna al sito</Link>
      </div>
    </main>
  );
}
