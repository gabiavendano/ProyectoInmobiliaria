// HU-04 / HU-05 — Acceso seguro al panel y preservación de la sesión con cookie HttpOnly.
import { test, expect } from "@playwright/test";
import { Dado, Cuando, Entonces, Y, cartel, loginAgentePorUI, requiereCredenciales, API_URL, COOKIE_SESION, USUARIO } from "../support/uat.js";

const cookieSesion = async (context) => (await context.cookies()).find((c) => c.name === COOKIE_SESION);

test.describe("Característica: Sesión segura del personal con cookie HttpOnly", () => {
  test.beforeEach(async ({ page }) => {
    await Dado(page, "que estoy en el catálogo público y no inicié sesión", async () => {
      await page.goto("/");
      await expect(page.locator("header.topbar").getByRole("button", { name: /Ingresar$/ })).toBeVisible();
    });
  });

  test("Escenario: Credenciales incorrectas muestran una alerta y no crean sesión", async ({ page, context }) => {
    await Cuando(page, `ingreso como agente «${USUARIO}» con una contraseña incorrecta`, async () => {
      await loginAgentePorUI(page, USUARIO, "contraseña-incorrecta-UAT");
    });
    await Entonces(page, "veo una alerta roja de error y sigo fuera del panel", async () => {
      const alerta = page.getByRole("alert");
      await expect(alerta).toBeVisible();
      await expect(alerta).not.toBeEmpty();
      await expect(page.locator("#page-title")).toHaveCount(0);
    });
    await Y(page, "el navegador no guardó ninguna cookie de sesión", async () => {
      expect(await cookieSesion(context)).toBeUndefined();
    });
    await cartel(page, "✔", "Acceso denegado correctamente", "ok");
  });

  test("Escenario: La sesión vive en una cookie HttpOnly y se preserva al recargar y en otra pestaña", async ({ page, context }) => {
    requiereCredenciales();

    await Cuando(page, "ingreso con credenciales válidas de administrador", async () => {
      await loginAgentePorUI(page);
    });
    await Entonces(page, "entro al Panel de Gestión", async () => {
      await expect(page.locator("#page-title")).toContainText("Panel General");
    });

    let cookie;
    await Y(page, `el servidor creó la cookie «${COOKIE_SESION}» con HttpOnly y SameSite`, async () => {
      cookie = await cookieSesion(context);
      expect(cookie, "Debe existir la cookie de sesión").toBeTruthy();
      expect(cookie.httpOnly).toBe(true);
      expect(["Lax", "Strict"]).toContain(cookie.sameSite);
      expect(cookie.value.split(".")).toHaveLength(3);   // es un JWT (encabezado.datos.firma)
      await cartel(page, "🍪", `${cookie.name} · HttpOnly=${cookie.httpOnly} · SameSite=${cookie.sameSite} · Secure=${cookie.secure} · Path=${cookie.path}`, "info");
      await page.waitForTimeout(1500);
    });

    await Y(page, "el JavaScript de la página NO puede leer el token (protección contra XSS)", async () => {
      const visibleParaJs = await page.evaluate(() => document.cookie);
      expect(visibleParaJs).not.toContain(COOKIE_SESION);
      const enStorage = await page.evaluate(() => JSON.stringify({ ...localStorage }));
      expect(enStorage).not.toContain(cookie.value);          // el token no está en localStorage
      await cartel(page, "🔒", `document.cookie = "${visibleParaJs}" → el token no es accesible desde JavaScript`, "info");
      await page.waitForTimeout(1500);
    });

    await Cuando(page, "recargo la página (F5)", async () => {
      await page.reload();
    });
    await Entonces(page, "sigo dentro del panel sin volver a loguearme", async () => {
      await expect(page.locator("#page-title")).toContainText("Panel General");
    });

    await Cuando(page, "abro el sistema en una pestaña nueva", async () => {
      const pestaña = await context.newPage();
      await pestaña.goto("/");
      await expect(pestaña.locator("#page-title")).toContainText("Panel General");
      await cartel(pestaña, "✔", "Pestaña nueva: la cookie HttpOnly mantiene la sesión", "ok");
      await pestaña.waitForTimeout(1200);
      await pestaña.close();
    });

    await Y(page, "la API reconoce la sesión solo con la cookie (GET /api/auth/me = 200)", async () => {
      const r = await page.request.get(`${API_URL}/api/auth/me`);
      expect(r.status()).toBe(200);
    });

    await Cuando(page, "cierro sesión desde el menú de usuario", async () => {
      await page.locator("button.user-profile").click();
      await page.getByRole("menuitem", { name: /Salir/ }).click();
    });
    await Entonces(page, "la cookie se elimina y la API rechaza el acceso (401)", async () => {
      await expect.poll(async () => (await cookieSesion(context))?.value || "").toBe("");
      const r = await page.request.get(`${API_URL}/api/auth/me`);
      expect(r.status()).toBe(401);
      await expect(page.locator("header.topbar").getByRole("button", { name: /Ingresar$/ })).toBeVisible();
    });
    await cartel(page, "✔", "Sesión con cookie HttpOnly validada de punta a punta", "ok");
  });
});
