@echo off
rem ============================================================================
rem  SGI - Inmobiliaria Del Castillo: inicia backend (Spring Boot) + frontend (Vite)
rem  Version para Windows de iniciar.sh. Doble clic o desde la consola: iniciar.bat
rem  Para apagar todo: detener.bat (o cerrar las ventanas "SGI Backend" y "SGI Frontend")
rem ============================================================================
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"
title SGI - Inicio

set "LOCAL_PROPS=backend\src\main\resources\application-local.properties"
set FALLO=0

echo Verificando requisitos...
set "JAVA_VERSION="
set "JAVA_MAJOR="
for /f "tokens=3" %%V in ('java -version 2^>^&1 ^| findstr /i "version"') do set "JAVA_VERSION=%%~V"
for /f "tokens=1 delims=.-" %%V in ("%JAVA_VERSION%") do set "JAVA_MAJOR=%%V"
if not defined JAVA_MAJOR (
  echo [X] No encuentro un JDK 25 o superior, o no pude determinar su version.
  set FALLO=1
) else (
  if %JAVA_MAJOR% LSS 25 (
    echo [X] Se requiere JDK 25 o superior. Detectado Java %JAVA_MAJOR%.
    set FALLO=1
  )
)
where node >nul 2>nul || (echo [X] No encuentro Node.js. Instalalo desde https://nodejs.org & set FALLO=1)
where npm  >nul 2>nul || (echo [X] No encuentro npm. & set FALLO=1)

if not exist "%LOCAL_PROPS%" (
  echo [X] Falta %LOCAL_PROPS%
  echo     Copio el modelo para que lo completes: usuario y clave de PostgreSQL y jwt.secret.
  copy "%LOCAL_PROPS%.example" "%LOCAL_PROPS%" >nul
  notepad "%LOCAL_PROPS%"
  set FALLO=1
) else (
  findstr /c:"CAMBIAR" "%LOCAL_PROPS%" >nul && echo [!] %LOCAL_PROPS% todavia tiene valores CAMBIAR. Si el backend no conecta a la base, completalos.
)

netstat -ano | findstr /r /c:":8080 .*LISTENING" /c:":8080 .*ESCUCHANDO" >nul && (echo [X] El puerto 8080 ya esta en uso. Ejecuta detener.bat o cerra la otra instancia. & set FALLO=1)
netstat -ano | findstr /r /c:":5173 .*LISTENING" /c:":5173 .*ESCUCHANDO" >nul && (echo [X] El puerto 5173 ya esta en uso. Ejecuta detener.bat o cerra la otra instancia. & set FALLO=1)

if "%FALLO%"=="1" goto :fin_error

if not exist "frontend\node_modules" (
  echo Instalando dependencias del frontend, solo la primera vez...
  pushd frontend
  call npm install || (popd & echo [X] Fallo npm install. & goto :fin_error)
  popd
)

echo Iniciando backend en una ventana nueva...
start "SGI Backend" /d "%~dp0backend" cmd /k mvnw.cmd spring-boot:run
echo Iniciando frontend en una ventana nueva...
start "SGI Frontend" /d "%~dp0frontend" cmd /k npm run dev -- --port 5173 --strictPort

echo Esperando a que todo responda (hasta 3 minutos)...
set /a N=0
:esperar
curl -s -o nul http://localhost:8080 && curl -s -o nul http://localhost:5173 && goto :listo
set /a N+=1
if %N% geq 180 goto :tarde
timeout /t 1 /nobreak >nul
goto :esperar

:listo
echo.
echo ==============================================================
echo   Todo listo
echo   Frontend:  http://localhost:5173
echo   Backend:   http://localhost:8080
echo   Para apagar: detener.bat
echo ==============================================================
start "" http://localhost:5173
goto :fin

:tarde
echo [!] Pasaron 3 minutos y algo todavia no responde. Revisa las ventanas "SGI Backend" y "SGI Frontend".
goto :fin

:fin_error
echo.
echo Corregi lo anterior y volve a ejecutar iniciar.bat
:fin
pause
endlocal
