import { expect, test, type Page } from "@playwright/test";
import { statSync } from "node:fs";
import { resolve } from "node:path";

const id = (p: Page, x: string) => p.locator(`[data-id="${x}"]`);

/** Raccoglie errori della console e pagine in errore. */
function ascolta(p: Page): string[] {
  const guai: string[] = [];
  p.on("console", (m) => { if (m.type() === "error") guai.push(m.text()); });
  p.on("pageerror", (e) => guai.push(String(e)));
  return guai;
}
async function nasce(p: Page, url: string, nome?: string) {
  await p.goto(url);
  await id(p, "uovo-1").click();
  await id(p, "conferma").click();
  for (let i = 0; i < 3; i++) {
    await id(p, "tocca").click();
    await p.waitForTimeout(150);
  }
  if (nome) await id(p, "nome").fill(nome);
  await id(p, "comincia").click();
  await id(p, "obiettivo-0").waitFor();
}
async function giornata(p: Page, quale = 0) {
  // Quando c'è una puntata, prima si sceglie il bivio.
  await p.locator('[data-id="bivio-0"], [data-id="obiettivo-0"]').first().waitFor();
  if (await id(p, "bivio-0").count()) await id(p, `bivio-${quale % 2}`).click();
  await id(p, `obiettivo-${quale}`).click();
  await id(p, "sera").click();
  await id(p, "risposta-0").click();
  await id(p, "continua").click();
  await id(p, "sera").click();
  await id(p, "domani").waitFor();
}

test("una partita nuova arriva al giorno 3 senza errori", async ({ page }) => {
  const guai = ascolta(page);
  await nasce(page, "./?seme=21", "Ciuffo");
  for (let g = 0; g < 2; g++) {
    await giornata(page, g);
    for (const s of ["pelosetto", "amici", "casa", "video", "citta"]) await id(page, `nav-${s}`).click();
    await id(page, "domani").click();
  }
  await expect(page.locator(".barra")).toContainText("Giorno 3");
  await expect(page.locator(".barra")).toContainText("Ciuffo");
  expect(guai).toEqual([]);
});

test("le storie arrivano a un finale e i giorni speciali si vedono, fino al giorno 9", async ({ page }) => {
  const guai = ascolta(page);
  await nasce(page, "./?seme=23");
  let bivi = 0, speciali = 0, finali = 0;
  for (let g = 0; g < 8; g++) {
    await page.locator('[data-id="bivio-0"], [data-id="obiettivo-0"]').first().waitFor();
    if (await id(page, "bivio-0").count()) {
      bivi++;
      // Ricaricando a metà scelta il bivio è ancora lì.
      if (bivi === 1) await page.reload();
    }
    if (await page.getByText("Giorno speciale").count()) speciali++;
    await giornata(page, g % 3);
    if (await page.getByText("Nuovo finale scoperto").count()) finali++;
    await id(page, "domani").click();
  }
  await expect(page.locator(".barra")).toContainText("Giorno 9");
  expect(bivi).toBeGreaterThanOrEqual(3);
  expect(speciali).toBeGreaterThanOrEqual(1);
  expect(finali).toBeGreaterThanOrEqual(1);
  expect(guai).toEqual([]);
});

test("chiudendo a metà giornata si riprende dallo stesso punto", async ({ page }) => {
  await nasce(page, "./?seme=22&prova");
  await id(page, "obiettivo-1").click();
  await page.waitForTimeout(4000);
  type G = { salva: { tempo: number; stato: { giornata: { eventi: { id: string }[] } } } };
  const leggi = () => page.evaluate(() => { const g = (window as unknown as { gioco: G }).gioco; return { t: g.salva.tempo, e: g.salva.stato.giornata.eventi.map((x) => x.id) }; });
  const prima = await leggi();
  expect(prima.t).toBeGreaterThan(2);
  await page.goto("./?prova");
  await id(page, "sera").waitFor();
  const dopo = await leggi();
  expect(dopo.e).toEqual(prima.e);
  expect(Math.abs(dopo.t - prima.t)).toBeLessThan(6);
  // Anche al momento educativo e la sera.
  await id(page, "sera").click();
  await id(page, "risposta-0").waitFor();
  await page.reload();
  await id(page, "risposta-2").click();
  await id(page, "continua").click();
  await id(page, "sera").click();
  await id(page, "domani").waitFor();
  await page.reload();
  await id(page, "domani").click();
  await expect(page.locator(".barra")).toContainText("Giorno 2");
});

test("il codice amico passa da un browser all'altro", async ({ page, browser }) => {
  const guai = ascolta(page);
  await nasce(page, "./?seme=23", "Nuvolò");
  await id(page, "nav-amici").click();
  const codice = await id(page, "mio-codice").inputValue();
  const altro = await browser.newContext({ viewport: page.viewportSize() });
  const p2 = await altro.newPage();
  await nasce(p2, new URL("./?seme=99", page.url()).href, "Tappo");
  await id(p2, "nav-amici").click();
  await id(p2, "incolla").fill(codice.slice(0, -12) + "zz" + codice.slice(-10));
  await id(p2, "invita").click();
  await expect(id(p2, "errore-codice")).toContainText("incompleto o rovinato");
  await id(p2, "incolla").fill(codice);
  await id(p2, "invita").click();
  await expect(p2.locator(".avviso")).toContainText("Nuvolò è arrivato");
  await expect(p2.locator(".contenuto")).toContainText("Visitatori: 1 su 5");
  await id(p2, "incolla").fill(codice);
  await id(p2, "invita").click();
  await expect(id(p2, "errore-codice")).toContainText("già in città");
  // Resta dopo la chiusura e si può salutare.
  await p2.reload();
  await id(p2, "nav-amici").click();
  await id(p2, "visitatore-v1").click();
  await id(p2, "rimuovi").click();
  await id(p2, "rimuovi-si").click();
  await expect(p2.locator(".contenuto")).toContainText("Visitatori: 0 su 5");
  await altro.close();
  expect(guai).toEqual([]);
});

test("esportare, importare e ricominciare", async ({ page }) => {
  await nasce(page, "./?seme=24", "Primo");
  await giornata(page);
  await id(page, "domani").click();
  await id(page, "impostazioni").click();
  const [f] = await Promise.all([page.waitForEvent("download"), id(page, "esporta").click()]);
  const file = await f.path();
  await id(page, "nuova").click();
  await id(page, "nuova-1").click();
  await id(page, "nuova-2").click();
  await nasce(page, "./?seme=25", "Secondo");
  await id(page, "impostazioni").click();
  await id(page, "file-importa").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await expect(page.locator(".errore")).toContainText("non è un salvataggio");
  await id(page, "file-importa").setInputFiles(file);
  await id(page, "importa-si").click();
  await expect(page.locator(".barra")).toContainText("Primo");
  await expect(page.locator(".barra")).toContainText("Giorno 2");
});

test("senza IndexedDB si gioca lo stesso, con un avviso", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, "indexedDB", { value: { open() { throw new Error("no"); } } }); });
  await page.goto("./?seme=26");
  await expect(page.locator(".avviso")).toContainText("non permette di salvare");
  await nasce(page, "./?seme=26");
  await giornata(page);
});

test("pelosetti.html funziona da file, senza rete, ed esporta il video", async ({ page, context }, info) => {
  test.skip(info.project.name !== "telefono", "basta una volta");
  await context.setOffline(true);
  const guai = ascolta(page), fuori: string[] = [];
  page.on("request", (r) => { if (!/^(file|data|blob):/.test(r.url())) fuori.push(r.url()); });
  await nasce(page, `file://${resolve("pelosetti.html")}?seme=27`);
  await giornata(page);
  const [f] = await Promise.all([page.waitForEvent("download", { timeout: 80_000 }), id(page, "salva-video").click()]);
  expect(f.suggestedFilename()).toMatch(/\.mp4$/);
  expect(statSync(await f.path()).size).toBeGreaterThan(500_000);
  await page.reload();
  await id(page, "domani").waitFor();
  expect(fuori).toEqual([]);
  expect(guai).toEqual([]);
});

test("giornata libera: va dove si vuole, suona a una porta, riprende dopo la ricarica e torna a casa", async ({ page }) => {
  const guai = ascolta(page);
  await nasce(page, "./?seme=31&prova");
  type G = { tempo: number; extra: unknown; impegnato: boolean; stato: { fase: string; giornata: { tappe: string[] } }; orario: { figura(i: string, t: number): { x: number; y: number; passo: number | null } } };
  const io = () => page.evaluate(() => { const g = (window as unknown as { gioco: G }).gioco; return g.orario.figura("io", g.tempo); });
  const fermo = () => page.waitForFunction(() => { const g = (window as unknown as { gioco: G }).gioco; return !g.impegnato && g.orario.figura("io", g.tempo).passo === null; }, null, { timeout: 30_000 });
  await id(page, "libera").click();
  await id(page, "mete").click();
  await id(page, "meta-supermercato").click();
  const prima = await io();
  await fermo();
  const dopo = await io();
  expect(Math.hypot(dopo.x - prima.x, dopo.y - prima.y)).toBeGreaterThan(2);
  await id(page, "fai-qui").click();
  await fermo();
  await page.reload();
  await id(page, "mete").waitFor();
  const ripreso = await io();
  expect(Math.hypot(dopo.x - ripreso.x, dopo.y - ripreso.y)).toBeLessThan(0.5);
  // Una casa qualsiasi: si arriva alla porta e la scheda si apre da sola.
  await id(page, "mete").click();
  await page.locator('[data-id^="meta-casa-"]').first().click();
  await page.waitForFunction(() => (window as unknown as { gioco: G }).gioco.extra !== null, null, { timeout: 30_000 });
  await expect(page.getByText(/^Casa di /).first()).toBeVisible();
  await id(page, "nav-citta").click();
  await id(page, "torna").click();
  // Se ha già vissuto abbastanza, la domanda del giorno arriva subito.
  await page.locator('[data-id="sera"], [data-id="risposta-0"]').first().waitFor();
  if (await id(page, "sera").count()) await id(page, "sera").click();
  await id(page, "risposta-0").click();
  await id(page, "continua").click();
  await id(page, "sera").click();
  await id(page, "domani").waitFor();
  // La porta di casa resta come la si lascia.
  await id(page, "nav-casa").click();
  await id(page, "porta-chiusa").click();
  await page.reload();
  await id(page, "nav-casa").click();
  await expect(id(page, "porta-chiusa")).toHaveAttribute("aria-pressed", "true");
  expect(guai).toEqual([]);
});
