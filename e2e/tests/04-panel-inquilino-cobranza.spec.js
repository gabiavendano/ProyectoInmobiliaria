// HU-09 / HU-10 — Panel del inquilino (Finanzas y Cobros → Cobranza Inquilino):
// los montos de mora que calcula la interfaz para un contrato real coinciden con la regla de negocio
// y la sesión (cookie HttpOnly) se mantiene al recargar. La prueba NO registra ningún cobro.
import { test, expect } from "@playwright/test";
import { Dado, Cuando, Entonces, Y, cartel, monto, r2, fechaIso, irAModulo } from "../support/uat.js";

const DIAS_ATRASO = 7;
const VALIDAR_TASA = process.env.UAT_VALIDAR_TASA !== "false";

async function abrirCobranza(page) {
  await irAModulo(page, "Finanzas y Cobros");
  await page.getByRole("button", { name: /Cobranza Inquilino/ }).click();
  await expect(page.getByText("Liquidación Mensual al Inquilino")).toBeVisible();
}

/** Recorre propiedades y unidades hasta encontrar una con contrato de alquiler activo (si hay una con 0,5 %, la prefiere). */
async function elegirContratoActivo(page, preferirTasa) {
  const selProp = page.getByTestId("cobro-propiedad");
  const selUni = page.locator(".form-group", { hasText: "2. Seleccionar Unidad" }).locator("select");
  const props = await selProp.locator("option").evaluateAll((os) => os.map((o) => o.value).filter(Boolean));
  let primero = null;
  for (const prop of props) {
    await selProp.selectOption(prop);
    const unidades = await selUni.locator("option").evaluateAll((os) => os.map((o) => o.value).filter(Boolean));
    for (const uni of unidades) {
      await selUni.selectOption(uni);
      if (await page.getByTestId("cobro-tasa").count() === 0) continue;
      const tasa = monto((await page.getByTestId("cobro-tasa").innerText()).replace("Mora diaria:", ""));
      const elegido = { prop, uni, tasa };
      if (preferirTasa == null || tasa === preferirTasa) return elegido;
      primero ??= elegido;
    }
  }
  if (primero) { await selProp.selectOption(primero.prop); await selUni.selectOption(primero.uni); }
  return primero;
}

async function seleccionar(page, elegido) {
  await page.getByTestId("cobro-propiedad").selectOption(elegido.prop);
  await page.locator(".form-group", { hasText: "2. Seleccionar Unidad" }).locator("select").selectOption(elegido.uni);
  await expect(page.getByTestId("cobro-tasa")).toBeVisible();
}

/** Busca un mes con alquiler pendiente de cobro (el actual o los siguientes). */
async function elegirMesConSaldo(page) {
  const mes = page.locator('input[type="month"]').first();
  const base = new Date();
  for (let i = 0; i < 6; i++) {
    const d = new Date(base.getFullYear(), base.getMonth() + i, 1);
    const valor = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    await mes.fill(valor);
    const importe = await page.getByTestId("cobro-importe").inputValue();
    if (Number(importe) > 0 && (await page.getByTestId("cobro-importe").isEnabled())) return { mes: valor, importe: Number(importe) };
  }
  return null;
}

test.describe("Característica: Cálculo transparente de la mora en el panel del inquilino", () => {
  test("Escenario: El alquiler pagado con 7 días de atraso suma la mora diaria correcta", async ({ page }) => {
    await Dado(page, "que soy administrador con sesión iniciada", async () => {
      await page.goto("/");
      await expect(page.locator("#page-title")).toBeVisible();
    });
    await Y(page, "abro Finanzas y Cobros → «Cobranza Inquilino»", async () => {
      await abrirCobranza(page);
    });

    let tasaPct = 0;
    let elegido = null;
    await Y(page, "selecciono un alquiler vigente con su inquilino", async () => {
      const sinContratos = await page.getByTestId("cobro-propiedad").locator("option", { hasText: "No hay alquileres vigentes" }).count();
      test.skip(sinContratos > 0, "No hay alquileres anuales vigentes cargados para demostrar");
      elegido = await elegirContratoActivo(page, VALIDAR_TASA ? 0.5 : null);
      test.skip(!elegido, "Ninguna propiedad o unidad tiene un contrato de alquiler activo");
      await expect(page.getByTestId("cobro-tasa")).toBeVisible();
      tasaPct = elegido.tasa;
      await cartel(page, "ℹ", `Contrato seleccionado · mora diaria pactada ${tasaPct.toLocaleString("es-AR")} %`, "info");
    });

    if (VALIDAR_TASA) {
      await Entonces(page, "el contrato tiene pactada una mora diaria del 0,5 %", async () => {
        expect(tasaPct, "Criterio de aceptación: tasa de mora diaria = 0,5 %").toBe(0.5);
      });
    }

    let datos;
    await Cuando(page, `simulo que el inquilino paga hoy con ${DIAS_ATRASO} días de atraso`, async () => {
      datos = await elegirMesConSaldo(page);
      test.skip(!datos, "Todos los meses próximos ya están cobrados");
      await page.getByTestId("cobro-vencimiento").fill(fechaIso(-DIAS_ATRASO));
      await page.getByTestId("cobro-fecha-pago").fill(fechaIso(0));
    });

    const verificarMontos = async () => {
      const moraEsperada = r2(DIAS_ATRASO * (tasaPct / 100) * datos.importe);
      await expect(page.getByTestId("cobro-dias-mora")).toHaveValue(String(DIAS_ATRASO));
      expect(monto(await page.getByTestId("cobro-mora").inputValue())).toBe(moraEsperada);
      const desglose = page.getByTestId("cobro-desglose-mora");
      await expect(desglose).toBeVisible();
      expect(monto(await page.getByTestId("cobro-mora-diaria").innerText())).toBe(r2(datos.importe * tasaPct / 100));
      await expect(page.getByTestId("cobro-formula")).toContainText(`${DIAS_ATRASO} días ×`);
      expect(monto(await page.getByTestId("cobro-alquiler-mas-mora").innerText())).toBe(r2(datos.importe + moraEsperada));
      // Total a cobrar = alquiler + mora + servicios prorrateados pendientes
      const servicios = monto(await page.locator(".form-group", { hasText: "Servicios Prorrateados" }).locator("input").inputValue());
      expect(monto(await page.getByTestId("cobro-total").innerText())).toBe(r2(datos.importe + moraEsperada + servicios));
      await desglose.scrollIntoViewIfNeeded();
      return moraEsperada;
    };

    let mora;
    await Entonces(page, `el panel muestra ${DIAS_ATRASO} días de mora y el interés = días × tasa × alquiler`, async () => {
      mora = await verificarMontos();
      await cartel(page, "✔", `Mora $ ${mora.toLocaleString("es-AR")} = ${DIAS_ATRASO} × ${tasaPct.toLocaleString("es-AR")} % × $ ${datos.importe.toLocaleString("es-AR")}`, "ok");
      await page.waitForTimeout(1200);
    });

    await Y(page, "la vista previa del recibo oficial se genera con esos montos (sin registrar el cobro)", async () => {
      await page.getByRole("button", { name: /Generar Recibo PDF/ }).click();
      await expect(page.getByRole("heading", { name: /Vista Previa del Recibo Oficial/ })).toBeVisible();
      await page.waitForTimeout(1500);
      await page.getByRole("button", { name: "Volver y corregir" }).click();
    });

    await Cuando(page, "recargo la página (la sesión depende solo de la cookie HttpOnly)", async () => {
      await page.reload();
      await expect(page.locator("#page-title")).toBeVisible();
      await abrirCobranza(page);
      await seleccionar(page, elegido);
      await page.locator('input[type="month"]').first().fill(datos.mes);
      await page.getByTestId("cobro-vencimiento").fill(fechaIso(-DIAS_ATRASO));
      await page.getByTestId("cobro-fecha-pago").fill(fechaIso(0));
    });
    await Entonces(page, "sigo logueado y los montos recalculados son idénticos", async () => {
      expect(await verificarMontos()).toBe(mora);
    });
    await cartel(page, "✔", "Panel del inquilino: montos y sesión validados", "ok");
  });
});
