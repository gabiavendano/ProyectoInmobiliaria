// Configuración de las Pruebas de Aceptación de Usuario (UAT) del SGI.
// Ejecutar en modo visual para la muestra:   npm run uat:ui
import { defineConfig, devices } from "@playwright/test";
import dotenv from "dotenv";

dotenv.config({ quiet: true });

export const FRONT_URL = process.env.FRONT_URL || "http://localhost:5173";
const lentitud = Number(process.env.UAT_LENTITUD_MS ?? 350);

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,                       // un solo navegador: el público sigue el flujo paso a paso
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: "reporte-uat", open: "never" }],
  ],
  use: {
    baseURL: FRONT_URL,
    locale: "es-AR",
    timezoneId: "America/Argentina/Cordoba",
    viewport: { width: 1440, height: 900 },
    trace: "on",                     // línea de tiempo completa en el reporte HTML
    screenshot: "on",
    video: "retain-on-failure",
    actionTimeout: 15_000,
    launchOptions: { slowMo: lentitud },
  },
  projects: [
    // 1) Inicia sesión una vez y guarda la cookie HttpOnly para los módulos del panel
    { name: "autenticacion", testMatch: /autenticacion\.setup\.js/ },
    // 2) Catálogo público y sesión: no necesitan sesión previa
    { name: "publico-y-sesion", testMatch: /0[12]-.*\.spec\.js/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    // 3) Panel de gestión: reutilizan la sesión guardada
    {
      name: "panel-gestion",
      testMatch: /0[34]-.*\.spec\.js/,
      dependencies: ["autenticacion"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, storageState: ".auth/admin.json" },
    },
  ],
});
