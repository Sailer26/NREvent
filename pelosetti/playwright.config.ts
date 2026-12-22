import { defineConfig } from "@playwright/test";

/** Le prove girano sul gioco costruito: prima serve `npm run build`. */
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  fullyParallel: true,
  workers: 3,
  reporter: "list",
  use: {
    baseURL: "http://localhost:4199",
    launchOptions: { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  },
  webServer: { command: "npx vite preview --port 4199 --strictPort", url: "http://localhost:4199", reuseExistingServer: true },
  projects: [
    { name: "telefono", use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
});
