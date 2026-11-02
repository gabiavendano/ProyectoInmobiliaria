@echo off
rem ============================================================================
rem  Pruebas de Aceptacion (UAT) del SGI con Playwright - version Windows
rem  Antes: ejecuta iniciar.bat (en la carpeta del proyecto) y espera "Todo listo".
rem ============================================================================
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"
title SGI - Pruebas UAT

where node >nul 2>nul || (echo [X] No encuentro Node.js. & goto :fin)

if not exist "node_modules" (
  echo Instalando dependencias de las pruebas, solo la primera vez...
  call npm install || (echo [X] Fallo npm install. & goto :fin)
)
echo Verificando el navegador Chromium de Playwright...
call npx playwright install chromium || (echo [X] No se pudo instalar Chromium. & goto :fin)

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo.
  echo Se creo el archivo .env. Completa UAT_PASSWORD con la clave de tu usuario admin, guarda y cerra el Bloc de notas.
  notepad ".env"
)
findstr /c:"UAT_PASSWORD=CAMBIAR" ".env" >nul && (
  echo [!] UAT_PASSWORD todavia dice CAMBIAR. Completalo, guarda y cerra el Bloc de notas.
  notepad ".env"
)

curl -s -o nul http://localhost:5173 || echo [!] El frontend no responde en http://localhost:5173. Ejecuta iniciar.bat primero.

:menu
echo.
echo   1. Modo visual para la muestra (Playwright UI)
echo   2. Demo en Chrome con pausas
echo   3. Corrida rapida sin ventana
echo   4. Abrir el reporte HTML
echo   5. Salir
choice /c 12345 /n /m "Elegi una opcion [1-5]: "
if errorlevel 5 goto :fin
if errorlevel 4 (call npm run reporte & goto :menu)
if errorlevel 3 (call npm run uat & goto :menu)
if errorlevel 2 (call npm run uat:demo & goto :menu)
if errorlevel 1 (call npm run uat:ui & goto :menu)

:fin
endlocal
