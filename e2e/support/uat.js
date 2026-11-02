// Utilidades compartidas por las pruebas UAT del SGI.
// - Pasos Gherkin (Dado / Cuando / Entonces / Y) que aparecen en el runner y en un cartel sobre la página.
// - Login por la interfaz, lectura de montos en formato argentino y datos de la API pública.
import { test, expect } from "@playwright/test";

export const API_URL = (process.env.API_URL || "http://localhost:8080").replace(/\/+$/, "");
export const USUARIO = process.env.UAT_USUARIO || "admin";
export const PASSWORD = process.env.UAT_PASSWORD || "";
export const COOKIE_SESION = "inmobiliaria_sesion";

/** Cartel fijo en la parte inferior de la página con el paso Gherkin que se está ejecutando. */
export async function cartel(page, palabra, texto, tono = "paso") {
  const colores = { paso: "#212121", ok: "#1B5E20", error: "#B71C1C", info: "#0D47A1" };
  try {
    await page.evaluate(({ palabra, texto, fondo }) => {
      let el = document.getElementById("uat-cartel");
      if (!el) {
        el = document.createElement("div");
        el.id = "uat-cartel";
        el.setAttribute("aria-hidden", "true");
        Object.assign(el.style, {
          position: "fixed", left: "16px", bottom: "16px", zIndex: 2147483647, maxWidth: "70vw",
          padding: "12px 18px", borderRadius: "10px", color: "white", font: "600 15px/1.35 Barlow, system-ui, sans-serif",
          boxShadow: "0 6px 24px rgba(0,0,0,.35)", pointerEvents: "none", borderLeft: "6px solid #D32F2F",
        });
        document.body.appendChild(el);
      }
      el.style.background = fondo;
      el.innerHTML = `<span style="color:#FFD54F;letter-spacing:.5px">${palabra}</span> ${texto.replace(/</g, "&lt;")}`;
    }, { palabra, texto, fondo: colores[tono] || colores.paso });
  } catch { /* página todavía sin cargar: el paso igual figura en el runner */ }
}

const crearPaso = (palabra) => (page, texto, accion) =>
  test.step(`${palabra} ${texto}`, async () => {
    await cartel(page, palabra, texto);
    await accion();
  }, { box: false });

export const Dado = crearPaso("Dado");
export const Cuando = crearPaso("Cuando");
export const Entonces = crearPaso("Entonces");
export const Y = crearPaso("Y");

/** "$ 14.700,00" / "US$ 120.000" -> 14700 / 120000 */
export const monto = (texto) => {
  const limpio = String(texto ?? "").replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  return Number(limpio);
};
export const r2 = (n) => Math.round(n * 100) / 100;

/** Fecha local AAAA-MM-DD desplazada n días respecto de hoy. */
export const fechaIso = (desplazamientoDias = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + desplazamientoDias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Login de agente/admin desde el catálogo público: Ingresar → Ingresá como Agente. */
export async function loginAgentePorUI(page, usuario = USUARIO, password = PASSWORD) {
  await page.locator("header.topbar").getByRole("button", { name: /Ingresar$/ }).click();
  await page.getByRole("button", { name: /Ingresá como Agente/ }).click();
  await page.getByPlaceholder("Email o usuario").fill(usuario);
  await page.locator('form input[name="password"]').last().fill(password);
  await page.getByRole("button", { name: /Ingresar al Panel/ }).click();
}

/** Abre un módulo del panel de gestión por el menú lateral. */
export async function irAModulo(page, nombre) {
  await page.getByRole("navigation", { name: "Secciones del panel" }).getByRole("button", { name: nombre }).click();
  await expect(page.locator("#page-title")).toContainText(nombre);
}

/** Propiedades del catálogo público según la API (oráculo de los filtros). */
export async function propiedadesPublicas(request) {
  const r = await request.get(`${API_URL}/api/propiedades/publicas`);
  expect(r.ok(), "La API pública de propiedades debe responder").toBeTruthy();
  return r.json();
}

export const requiereCredenciales = () => {
  test.skip(!PASSWORD, "Falta UAT_PASSWORD en e2e/.env (copiá .env.example como .env)");
};
