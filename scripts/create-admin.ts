// Crea o aggiorna un utente admin.
// Uso: npm run create-admin -- email@nr-event.ch "Nome Cognome"
// La password si inserisce da terminale (non resta nella cronologia della shell).
import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword, PASSWORD_MIN } from "../src/lib/auth/password";

async function ask(q: string) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const a = await rl.question(q);
  rl.close();
  return a;
}

async function main() {
  const [email, ...nameParts] = process.argv.slice(2);
  const nome = nameParts.join(" ").trim();
  if (!email || !email.includes("@") || !nome) {
    console.error('Uso: npm run create-admin -- email@nr-event.ch "Nome Cognome"');
    process.exit(1);
  }
  const password = process.env.ADMIN_PASSWORD ?? (await ask(`Password per ${email} (min ${PASSWORD_MIN} caratteri): `));
  if (password.length < PASSWORD_MIN) {
    console.error(`Password troppo corta (minimo ${PASSWORD_MIN} caratteri).`);
    process.exit(1);
  }
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  const passwordHash = await hashPassword(password);
  const u = await db.utente.upsert({
    where: { email: email.toLowerCase() },
    create: { email: email.toLowerCase(), nome, passwordHash },
    update: { nome, passwordHash, attivo: true },
  });
  console.log(`Utente pronto: ${u.nome} <${u.email}>`);
  await db.$disconnect();
}

main();
