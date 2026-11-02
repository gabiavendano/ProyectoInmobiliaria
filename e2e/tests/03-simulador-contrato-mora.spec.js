// HU-06 / HU-07 / HU-08 — Simulación de un contrato de alquiler con desglose transparente de la mora diaria (0,5 %).
// Regla de negocio: Mora = días de atraso × tasa diaria × canon base (redondeo a 2 decimales).
// Los honorarios de administración se calculan sobre el canon (nunca sobre la mora).
import { test, expect } from "@playwright/test";
import { Dado, Cuando, Entonces, Y, cartel, monto, r2, irAModulo } from "../support/uat.js";

const CANON = 420000;
const TASA = 0.5;          // % diario
const HONORARIOS = 10;     // %

// Esquema del escenario (Scenario Outline): cada fila es un caso de aceptación.
const EJEMPLOS = [
  { dias: 0, mora: 0 },
  { dias: 5, mora: 10500 },
  { dias: 10, mora: 21000 },
  { dias: 30, mora: 63000 },
];

test.describe("Característica: Simulación de contrato de alquiler y mora diaria", () => {
  test.beforeEach(async ({ page }) => {
    await Dado(page, "que soy administrador con sesión iniciada (cookie HttpOnly)", async () => {
      await page.goto("/");
      await expect(page.locator("#page-title")).toBeVisible();
    });
    await Y(page, "abro Finanzas y Cobros → «Simulador Contrato y Mora»", async () => {
      await irAModulo(page, "Finanzas y Cobros");
      await page.getByRole("button", { name: /Simulador Contrato y Mora/ }).click();
      await expect(page.getByTestId("simulador-contrato")).toBeVisible();
    });
  });

  for (const ej of EJEMPLOS) {
    test(`Escenario: Pago con ${ej.dias} día(s) de retraso sobre un canon de $ ${CANON.toLocaleString("es-AR")}`, async ({ page }) => {
      const hon = r2(CANON * HONORARIOS / 100);
      const total = r2(CANON + ej.mora);

      await Cuando(page, `cargo canon $ ${CANON.toLocaleString("es-AR")}, mora diaria ${TASA} % y ${ej.dias} días de retraso`, async () => {
        await page.getByTestId("sim-canon").fill(String(CANON));
        await page.getByTestId("sim-tasa").fill(String(TASA));
        await page.getByTestId("sim-honorarios").fill(String(HONORARIOS));
        await page.getByTestId("sim-dias").fill(String(ej.dias));
      });
      await Y(page, "presiono «Generar simulación»", async () => {
        await page.getByTestId("sim-generar").click();
        await expect(page.getByTestId("sim-resultado")).toBeVisible();
      });

      if (ej.dias === 0) {
        await Entonces(page, "el sistema indica que el pago está en término y no corresponde mora", async () => {
          await expect(page.getByTestId("sim-sin-mora")).toBeVisible();
          await expect(page.getByTestId("sim-tabla-mora")).toHaveCount(0);
        });
      } else {
        await Entonces(page, `veo la mora por día $ ${(CANON * TASA / 100).toLocaleString("es-AR")} y ${ej.dias} días de atraso`, async () => {
          expect(monto(await page.getByTestId("sim-res-mora-diaria").innerText())).toBe(r2(CANON * TASA / 100));
          await expect(page.getByTestId("sim-res-dias")).toHaveText(String(ej.dias));
          await expect(page.getByTestId("sim-res-tasa")).toHaveText("0,5 %");
        });
        await Y(page, `la mora total es $ ${ej.mora.toLocaleString("es-AR")} y la fórmula queda a la vista`, async () => {
          expect(monto(await page.getByTestId("sim-res-mora-total").innerText())).toBe(ej.mora);
          await expect(page.getByTestId("sim-formula")).toContainText(`${ej.dias} días × 0,5 %`);
        });
        await Y(page, `la tabla tiene ${ej.dias} filas y el último acumulado coincide con la mora total`, async () => {
          const filas = page.getByTestId("sim-tabla-mora").locator("tbody tr");
          await expect(filas).toHaveCount(ej.dias);
          const ultima = filas.last().locator("td");
          expect(monto(await ultima.nth(3).innerText())).toBe(ej.mora);
          expect(monto(await ultima.nth(4).innerText())).toBe(total);
          await filas.last().scrollIntoViewIfNeeded();
        });
      }

      await Y(page, `el total a pagar por el inquilino es $ ${total.toLocaleString("es-AR")}`, async () => {
        expect(monto(await page.getByTestId("sim-res-total-pagar").innerText())).toBe(total);
      });
      await Y(page, `los honorarios ($ ${hon.toLocaleString("es-AR")}) se calculan solo sobre el canon y la mora va al propietario`, async () => {
        expect(monto(await page.getByTestId("sim-res-honorarios").innerText())).toBe(hon);
        expect(monto(await page.getByTestId("sim-res-neto").innerText())).toBe(r2(total - hon));
        await page.getByTestId("sim-res-neto").scrollIntoViewIfNeeded();
      });
      await cartel(page, "✔", `Desglose de mora validado para ${ej.dias} día(s)`, "ok");
    });
  }

  test("Escenario: Datos inválidos muestran alerta roja y bloquean la simulación", async ({ page }) => {
    const alerta = page.getByTestId("sim-errores");
    const generar = page.getByTestId("sim-generar");

    await Cuando(page, "dejo el canon vacío", async () => {
      await page.getByTestId("sim-canon").fill("");
    });
    await Entonces(page, "veo la alerta «El canon mensual debe ser mayor a cero» y el botón queda deshabilitado", async () => {
      await expect(alerta).toContainText("El canon mensual debe ser mayor a cero");
      await expect(generar).toBeDisabled();
    });

    await Cuando(page, "cargo un canon válido pero 400 días de retraso", async () => {
      await page.getByTestId("sim-canon").fill(String(CANON));
      await page.getByTestId("sim-dias").fill("400");
    });
    await Entonces(page, "el sistema rechaza los días fuera de rango (0 a 365)", async () => {
      await expect(alerta).toContainText("Los días de retraso deben ser un número entero entre 0 y 365");
      await expect(generar).toBeDisabled();
    });

    await Cuando(page, "cargo una tasa de mora del 150 %", async () => {
      await page.getByTestId("sim-dias").fill("5");
      await page.getByTestId("sim-tasa").fill("150");
    });
    await Entonces(page, "el sistema rechaza la tasa fuera de rango", async () => {
      await expect(alerta).toContainText("La tasa de mora diaria debe estar entre 0 % y 100 %");
      await expect(generar).toBeDisabled();
    });

    await Cuando(page, "corrijo la tasa a 0,5 %", async () => {
      await page.getByTestId("sim-tasa").fill(String(TASA));
    });
    await Entonces(page, "la alerta desaparece y puedo generar la simulación", async () => {
      await expect(alerta).toHaveCount(0);
      await expect(generar).toBeEnabled();
      await generar.click();
      expect(monto(await page.getByTestId("sim-res-mora-total").innerText())).toBe(10500);
    });
    await cartel(page, "✔", "Validaciones de datos de entrada verificadas", "ok");
  });
});
