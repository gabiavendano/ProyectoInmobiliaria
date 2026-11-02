// HU-01 / HU-02 / HU-03 — Búsqueda de propiedades en el catálogo público (sin iniciar sesión).
// Oráculo: la API pública /api/propiedades/publicas. La prueba aplica la misma regla de negocio
// y verifica que la interfaz muestre exactamente las propiedades que corresponden.
import { test, expect } from "@playwright/test";
import { Dado, Cuando, Entonces, Y, cartel, monto, propiedadesPublicas } from "../support/uat.js";

const operacionesDe = (p) => (p.operaciones?.length ? p.operaciones : [p.tipoOperacion]);
const contador = (page) => page.getByText(/^\d+ propiedades$/);
const filtro = (page, etiqueta) => page.locator(".search-field", { hasText: etiqueta }).locator("select");

test.describe("Característica: Búsqueda y filtrado en el catálogo público", () => {
  let props = [];

  test.beforeEach(async ({ page, request }) => {
    props = await propiedadesPublicas(request);
    await Dado(page, "que soy un visitante en el catálogo público de Inmobiliaria Del Castillo", async () => {
      await page.goto("/");
      await expect(page.locator("header.topbar").getByRole("button", { name: /Ingresar$/ })).toBeVisible();
    });
    await Y(page, `veo el listado completo de ${props.length} propiedades publicadas`, async () => {
      await page.getByRole("button", { name: "Listado" }).click();
      await expect(contador(page)).toHaveText(`${props.length} propiedades`);
    });
  });

  test("Escenario: Filtrar por tipo de operación «Venta»", async ({ page }) => {
    const esperadas = props.filter((p) => operacionesDe(p).includes("Venta"));
    await Cuando(page, "elijo la operación «Venta» en el buscador", async () => {
      await filtro(page, "Operación").selectOption("Venta");
    });
    await Entonces(page, `el listado muestra solo las ${esperadas.length} propiedades en venta`, async () => {
      await expect(contador(page)).toHaveText(`${esperadas.length} propiedades`);
      await expect(page.locator(".properties-grid > .card")).toHaveCount(esperadas.length);
      for (const p of esperadas) await expect(page.locator(".properties-grid").getByText(p.titulo, { exact: true })).toBeVisible();
    });
    await cartel(page, "✔", "Filtro por operación validado", "ok");
  });

  test("Escenario: Filtrar por zona y rango de precio en dólares", async ({ page }) => {
    const enDolares = props.filter((p) => p.moneda === "USD" && Number(p.precio) > 0);
    test.skip(enDolares.length === 0, "No hay propiedades publicadas en USD para probar el rango");
    const zona = enDolares[0].zona || "Sin zona";
    const precios = enDolares.map((p) => Number(p.precio));
    const min = Math.floor(Math.min(...precios) * 0.9);
    const max = Math.ceil(Math.max(...precios) * 1.1);
    const esperadas = enDolares.filter((p) => (p.zona || "Sin zona") === zona && Number(p.precio) >= min && Number(p.precio) <= max);

    await Cuando(page, `elijo la zona «${zona}»`, async () => {
      await filtro(page, "Zona").selectOption(zona);
    });
    await Y(page, `abro «Filtros» y cargo un precio entre US$ ${min} y US$ ${max}`, async () => {
      await page.getByRole("button", { name: /Filtros/ }).click();
      await page.getByLabel("Moneda").selectOption("USD");
      await page.getByLabel("Precio mínimo").fill(String(min));
      await page.getByLabel("Precio máximo").fill(String(max));
      await page.getByRole("button", { name: "Aplicar" }).click();
    });
    await Entonces(page, `veo ${esperadas.length} propiedad(es) y todas cumplen zona y precio`, async () => {
      await expect(contador(page)).toHaveText(`${esperadas.length} propiedades`);
      const tarjetas = page.locator(".properties-grid > .card");
      await expect(tarjetas).toHaveCount(esperadas.length);
      for (let i = 0; i < esperadas.length; i++) {
        const t = tarjetas.nth(i);
        await expect(t.locator(".card-zone")).toContainText(zona);
        const precio = monto(await t.locator(".card-price").innerText());
        expect(precio).toBeGreaterThanOrEqual(min);
        expect(precio).toBeLessThanOrEqual(max);
      }
    });
    await cartel(page, "✔", "Filtro combinado zona + precio validado", "ok");
  });

  test("Escenario: Búsqueda sin coincidencias y limpieza de filtros", async ({ page }) => {
    await Cuando(page, "busco propiedades de más de US$ 999.999.999", async () => {
      await page.getByRole("button", { name: /Filtros/ }).click();
      await page.getByLabel("Moneda").selectOption("USD");
      await page.getByLabel("Precio mínimo").fill("999999999");
    });
    await Entonces(page, "el sistema me informa «No se encontraron resultados»", async () => {
      await expect(page.getByRole("heading", { name: "No se encontraron resultados" })).toBeVisible();
      await expect(contador(page)).toHaveText("0 propiedades");
    });
    await Cuando(page, "presiono «Limpiar»", async () => {
      await page.getByRole("button", { name: "Limpiar" }).click();
    });
    await Entonces(page, `vuelvo a ver las ${props.length} propiedades`, async () => {
      await expect(contador(page)).toHaveText(`${props.length} propiedades`);
    });
    await cartel(page, "✔", "Mensaje de lista vacía y limpieza validados", "ok");
  });
});
