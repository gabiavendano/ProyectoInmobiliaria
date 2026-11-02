// Inicia sesión una sola vez y guarda el estado del navegador (incluida la cookie HttpOnly)
// para que los módulos del panel arranquen ya logueados.
import { test as setup, expect } from "@playwright/test";
import { loginAgentePorUI, requiereCredenciales, COOKIE_SESION } from "../support/uat.js";

setup("Iniciar sesión como administrador y guardar la cookie de sesión", async ({ page, context }) => {
  requiereCredenciales();
  await page.goto("/");
  await loginAgentePorUI(page);
  await expect(page.locator("#page-title")).toBeVisible();
  const cookie = (await context.cookies()).find((c) => c.name === COOKIE_SESION);
  expect(cookie, "El servidor debe crear la cookie de sesión").toBeTruthy();
  await context.storageState({ path: ".auth/admin.json" });
});
