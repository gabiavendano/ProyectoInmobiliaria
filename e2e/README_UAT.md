# Pruebas de Aceptación de Usuario (UAT) — SGI · Equipo 4 (Elementa)

Suite E2E visual con **Playwright** para la Muestra Institucional (Verificación y Validación de Programas).

| Archivo | Historias | Qué valida |
|---|---|---|
| `tests/01-catalogo-publico.spec.js` | HU-01, HU-02, HU-03 | Filtros del catálogo público (operación, zona, precio, sin resultados). El oráculo es la API pública. |
| `tests/02-sesion-cookie-httponly.spec.js` | HU-04, HU-05 | Login inválido (alerta roja), cookie `inmobiliaria_sesion` HttpOnly + SameSite, sesión preservada al recargar y en otra pestaña, logout → 401. |
| `tests/03-simulador-contrato-mora.spec.js` | HU-06, HU-07, HU-08, HU-10 | Simulador de contrato: desglose de mora 0,5 % diaria para 0/5/10/30 días, honorarios y neto; datos inválidos. |
| `tests/04-panel-inquilino-cobranza.spec.js` | HU-09, HU-10 | Cobranza Inquilino con un contrato real: 7 días de atraso, mora, total, vista previa del recibo, recarga con sesión. **No registra cobros.** |
| `features/*.feature` | — | Los mismos escenarios escritos en Gherkin (español) para el dossier. |

## 1. Instalación (una sola vez)

```bash
cd e2e
npm install
npx playwright install chromium
cp .env.example .env      # y completá UAT_PASSWORD con la clave de tu usuario admin
```

## 2. Antes de correr

1. Levantá el sistema: desde la raíz `./iniciar.sh` (backend :8080 + frontend :5173).
2. Tiene que existir al menos **un alquiler anual Vigente en pesos** (lo usa la prueba 04).
   Para cumplir el criterio de la consigna, ese contrato debe tener **Interés diario por mora = 0.005** (0,5 %).
   Editalo en *Operaciones y Contratos → Editar → Interés diario por mora*. Si usás una base nueva, el `DataSeeder` ya lo crea con 0,005.
   Si preferís no tocarlo: `UAT_VALIDAR_TASA=false` en `.env` (se siguen validando los montos con la tasa que tenga).

## 3. Ejecutar

| Comando | Para qué |
|---|---|
| `npm run uat:ui` | **Modo visual para la muestra** (Playwright UI): lista de escenarios, pasos Dado/Cuando/Entonces, línea de tiempo y navegador en vivo. |
| `npm run uat:demo` | Abre Chrome real y corre todo en orden, con pausas (`UAT_LENTITUD_MS`). |
| `npm run uat` | Corrida rápida sin ventana (para chequear antes de presentar). |
| `npm run reporte` | Abre el **reporte HTML** (capturas + trazas) para los stakeholders. |

Durante la ejecución aparece un cartel abajo a la izquierda con el paso Gherkin actual (y la cookie 🍪 cuando se valida la sesión).

## 4. Notas
- El login de las pruebas se hace por la interfaz: *Ingresar → Ingresá como Agente*.
- El límite de seguridad bloquea 5 logins fallidos en 15 minutos por usuario: la suite usa solo 1 intento fallido por corrida.
- Si cambiás textos o botones de la interfaz, actualizá los selectores (`getByRole`, `getByTestId`).
