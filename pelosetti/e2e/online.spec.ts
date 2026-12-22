import { expect, test, type Browser, type Page } from "@playwright/test";

/** Due giocatori veri sullo stesso server: ONLINE_URL=http://127.0.0.1:5400 CODICE=… npx playwright test online */
const URL_ONLINE = process.env.ONLINE_URL;
test.skip(!URL_ONLINE, "serve un server acceso");
const id = (p: Page, x: string) => p.locator(`[data-id="${x}"]`);

async function giocatore(browser: Browser, uovo: number, nome: string, largo: number) {
  const c = await browser.newContext({ viewport: { width: largo, height: 844 } }), p = await c.newPage(), guai: string[] = [];
  p.on("console", (m) => { if (m.type() === "error") guai.push(m.text()); });
  p.on("pageerror", (e) => guai.push(String(e)));
  await p.goto(`${URL_ONLINE}/?seme=${40 + uovo}&prova`);
  await id(p, `uovo-${uovo}`).click();
  await id(p, "conferma").click();
  for (let i = 0; i < 3; i++) {
    await id(p, "tocca").click();
    await p.waitForTimeout(150);
  }
  await id(p, "nome").fill(nome);
  await id(p, "comincia").click();
  await id(p, "nav-amici").click();
  await id(p, "apri-online").click();
  return { p, guai };
}
const codice = async (p: Page, c: string) => {
  await id(p, "invito-online").fill(c);
  await id(p, "entra-online").click();
};

test("due giocatori si vedono in città, uno suona, l'altro apre e stanno nella stessa stanza", async ({ browser }) => {
  const A = `Aa${Date.now() % 1e5}`, B = `Bb${Date.now() % 1e5}`;
  const [a, b] = await Promise.all([giocatore(browser, 0, A, 390), giocatore(browser, 2, B, 1280)]);
  await codice(a.p, "sbagliato");
  await expect(id(a.p, "errore-online")).toContainText("non apre");
  await codice(a.p, process.env.CODICE ?? "PROVA-1");
  await codice(b.p, process.env.CODICE ?? "PROVA-1");
  await expect(a.p.getByRole("button", { name: new RegExp(B) })).toBeVisible();

  // B gira libero: A lo vede camminare in strada, con il nome sopra.
  await id(b.p, "nav-citta").click();
  await id(b.p, "libera").click();
  await id(b.p, "mete").click();
  await id(b.p, "meta-piazza").click();
  await id(a.p, "nav-citta").click();
  await expect(a.p.locator(".targa", { hasText: B })).toHaveCount(1);
  const dove = () => a.p.evaluate((n) => { const g = (window as unknown as { gioco: { rete: { altri: Map<string, { nome: string; vx: number; vy: number }> } } }).gioco; const x = [...g.rete.altri.values()].find((k) => k.nome === n)!; return [x.vx, x.vy]; }, B);
  const p0 = await dove();
  await expect.poll(async () => { const p1 = await dove(); return Math.hypot(p1[0]! - p0[0]!, p1[1]! - p0[1]!); }, { timeout: 15_000 }).toBeGreaterThan(1);
  if (process.env.FOTO) await a.p.screenshot({ path: `${process.env.FOTO}/on-citta.png` });

  // B suona da A. La gabbietta ha due posti: c'è spazio per uno.
  await id(b.p, "nav-amici").click();
  await id(b.p, "apri-online").click();
  await b.p.getByRole("button", { name: new RegExp(A) }).click();
  await id(b.p, "suona-online").click();
  await expect(id(a.p, "apri-si")).toBeVisible();
  if (process.env.FOTO) await a.p.screenshot({ path: `${process.env.FOTO}/on-suona.png` });
  await id(a.p, "apri-si").click();
  await expect(id(b.p, "esci-stanza")).toBeVisible();
  await id(a.p, "nav-amici").click();
  await id(a.p, "apri-online").click();
  await id(a.p, "raggiungi").click();
  await expect(id(a.p, "posti-stanza")).toContainText("2 su 2");
  await id(b.p, "stanza").click({ position: { x: 190, y: 190 } });
  await id(b.p, "gesto-ciao").click();
  await b.p.waitForTimeout(900);
  if (process.env.FOTO) for (const [n, x] of [["a", a], ["b", b]] as const) await x.p.screenshot({ path: `${process.env.FOTO}/on-stanza-${n}.png` });

  // A chiude la porta mentre sono dentro: B torna fuori.
  await id(a.p, "nav-casa").click();
  await id(a.p, "porta-chiusa").click();
  await expect(id(b.p, "esci-stanza")).toHaveCount(0);
  // Chi ricarica rientra da solo; chi se ne va cancella i suoi dati.
  await b.p.reload();
  await id(b.p, "nav-amici").click();
  await id(b.p, "apri-online").click();
  await expect(id(b.p, "stato-online")).toContainText("Sei in città");
  if (process.env.FOTO) await b.p.screenshot({ path: `${process.env.FOTO}/on-elenco.png` });
  await id(b.p, "lascia-online").click();
  await id(b.p, "lascia-si").click();
  await expect(id(b.p, "invito-online")).toBeVisible();
  // Il primo codice sbagliato è un 403: il browser lo segna da solo.
  expect([...a.guai, ...b.guai].filter((g) => !g.includes("403"))).toEqual([]);
});
